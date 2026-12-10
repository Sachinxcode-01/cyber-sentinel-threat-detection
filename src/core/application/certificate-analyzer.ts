import type {
  CertificateInspectionSummary,
  CertificateMetadata,
  CertificateVerificationStatus,
} from '@/core/application/types';
import { bytesToHex, computeSha256Hex } from '@/core/crypto/file-hash';

const APK_SIG_SCHEME_V2_ID = 0x7109871a;
const APK_SIG_SCHEME_V3_ID = 0xf05368c0;

interface DerNode {
  tag: number;
  constructed: boolean;
  headerLength: number;
  length: number;
  valueStart: number;
  valueEnd: number;
  totalEnd: number;
}

const OID_LABELS: Record<string, string> = {
  '2.5.4.3': 'CN',
  '2.5.4.6': 'C',
  '2.5.4.7': 'L',
  '2.5.4.8': 'ST',
  '2.5.4.10': 'O',
  '2.5.4.11': 'OU',
  '1.2.840.113549.1.9.1': 'E',
};

function readDerNode(bytes: Uint8Array, offset: number, limit: number): DerNode | null {
  if (offset < 0 || offset + 2 > limit) return null;
  const tag = bytes[offset]!;
  const constructed = (tag & 0x20) !== 0;
  const lenByte = bytes[offset + 1]!;

  let length = 0;
  let headerLength = 2;

  if ((lenByte & 0x80) === 0) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    // Reject indefinite length (0) or overly large length fields (> 4 bytes)
    if (numOctets === 0 || numOctets > 4 || offset + 2 + numOctets > limit) {
      return null;
    }
    headerLength = 2 + numOctets;
    for (let i = 0; i < numOctets; i++) {
      length = (length << 8) | bytes[offset + 2 + i]!;
    }
    if (length < 0) return null;
  }

  const valueStart = offset + headerLength;
  const valueEnd = valueStart + length;
  if (valueEnd > limit || valueEnd < valueStart) return null;

  return {
    tag,
    constructed,
    headerLength,
    length,
    valueStart,
    valueEnd,
    totalEnd: valueEnd,
  };
}

function readDerChildren(bytes: Uint8Array, start: number, end: number): DerNode[] {
  const children: DerNode[] = [];
  let cursor = start;
  while (cursor < end && children.length < 64) {
    const node = readDerNode(bytes, cursor, end);
    if (!node) break;
    children.push(node);
    cursor = node.totalEnd;
  }
  return children;
}

function decodeOid(bytes: Uint8Array, start: number, end: number): string {
  if (start >= end) return '';
  const first = bytes[start]!;
  const parts = [Math.floor(first / 40), first % 40];
  let value = 0;
  for (let i = start + 1; i < end; i++) {
    const b = bytes[i]!;
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) {
      parts.push(value);
      value = 0;
    }
  }
  return parts.join('.');
}

function decodeAsn1String(bytes: Uint8Array, node: DerNode): string {
  const slice = bytes.subarray(node.valueStart, node.valueEnd);
  if (node.tag === 0x1e) {
    // BMPString (UTF-16BE)
    let out = '';
    for (let i = 0; i + 1 < slice.length; i += 2) {
      out += String.fromCharCode(((slice[i] ?? 0) << 8) | (slice[i + 1] ?? 0));
    }
    return out;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(slice);
}

function parseDistinguishedName(bytes: Uint8Array, nameNode: DerNode): string {
  const rdns = readDerChildren(bytes, nameNode.valueStart, nameNode.valueEnd);
  const parts: string[] = [];

  for (const rdnSet of rdns) {
    const attrs = readDerChildren(bytes, rdnSet.valueStart, rdnSet.valueEnd);
    for (const attrSeq of attrs) {
      const pair = readDerChildren(bytes, attrSeq.valueStart, attrSeq.valueEnd);
      if (pair.length < 2) continue;
      const oidNode = pair[0]!;
      const valNode = pair[1]!;
      const oid = decodeOid(bytes, oidNode.valueStart, oidNode.valueEnd);
      const label = OID_LABELS[oid] ?? oid;
      const val = decodeAsn1String(bytes, valNode).trim();
      if (val) {
        parts.push(`${label}=${val}`);
      }
    }
  }

  return parts.join(', ') || 'Unavailable';
}

function parseAsn1Time(bytes: Uint8Array, node: DerNode): string | null {
  const raw = new TextDecoder('ascii', { fatal: false })
    .decode(bytes.subarray(node.valueStart, node.valueEnd))
    .trim();

  // UTCTime: YYMMDDHHMMSSZ
  if (node.tag === 0x17) {
    const m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(raw);
    if (!m) return raw || null;
    const yy = Number.parseInt(m[1]!, 10);
    const year = yy >= 50 ? 1900 + yy : 2000 + yy;
    return `${year}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] ?? '00'}Z`;
  }

  // GeneralizedTime: YYYYMMDDHHMMSSZ
  if (node.tag === 0x18) {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(raw);
    if (!m) return raw || null;
    return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] ?? '00'}Z`;
  }

  return raw || null;
}

async function parseX509CertificateDer(
  certDer: Uint8Array,
  slot: number,
  sourceEntry: string,
  signingScheme: CertificateMetadata['signingScheme'],
): Promise<CertificateMetadata | null> {
  const root = readDerNode(certDer, 0, certDer.byteLength);
  if (!root || root.tag !== 0x30) return null;

  const certSeq = readDerChildren(certDer, root.valueStart, root.valueEnd);
  if (certSeq.length < 1) return null;

  const tbs = certSeq[0]!;
  if (tbs.tag !== 0x30) return null;

  const tbsFields = readDerChildren(certDer, tbs.valueStart, tbs.valueEnd);
  if (tbsFields.length < 6) return null;

  let idx = 0;
  // Optional [0] EXPLICIT Version
  if ((tbsFields[0]?.tag ?? 0) === 0xa0) {
    idx = 1;
  }

  const serialNode = tbsFields[idx];
  const issuerNode = tbsFields[idx + 2];
  const validityNode = tbsFields[idx + 3];
  const subjectNode = tbsFields[idx + 4];

  if (!serialNode || !issuerNode || !validityNode || !subjectNode) return null;

  const serialNumber = bytesToHex(
    certDer.subarray(serialNode.valueStart, serialNode.valueEnd),
  );
  const issuer = parseDistinguishedName(certDer, issuerNode);
  const subject = parseDistinguishedName(certDer, subjectNode);

  const validityChildren = readDerChildren(certDer, validityNode.valueStart, validityNode.valueEnd);
  const notBefore = validityChildren[0] ? parseAsn1Time(certDer, validityChildren[0]) : null;
  const notAfter = validityChildren[1] ? parseAsn1Time(certDer, validityChildren[1]) : null;

  const sha256Fingerprint = await computeSha256Hex(certDer);

  return {
    slot,
    sourceEntry,
    signingScheme,
    subject,
    issuer,
    serialNumber,
    notBefore,
    notAfter,
    sha256Fingerprint,
    selfSigned: subject !== 'Unavailable' && issuer !== 'Unavailable' ? subject === issuer : null,
  };
}

function extractDerCertsFromPkcs7(pkcs7Bytes: Uint8Array): Uint8Array[] {
  const certs: Uint8Array[] = [];
  const root = readDerNode(pkcs7Bytes, 0, pkcs7Bytes.byteLength);
  if (!root || root.tag !== 0x30) return certs;

  const contentInfoChildren = readDerChildren(pkcs7Bytes, root.valueStart, root.valueEnd);
  if (contentInfoChildren.length < 2) return certs;

  const contentWrapper = contentInfoChildren[1]!;
  // [0] EXPLICIT SignedData
  const signedDataNodes = readDerChildren(
    pkcs7Bytes,
    contentWrapper.valueStart,
    contentWrapper.valueEnd,
  );
  const signedData = signedDataNodes[0];
  if (!signedData || signedData.tag !== 0x30) return certs;

  const sdChildren = readDerChildren(pkcs7Bytes, signedData.valueStart, signedData.valueEnd);
  // Look for [0] IMPLICIT certificates (tag 0xa0)
  for (const child of sdChildren) {
    if (child.tag === 0xa0) {
      const certNodes = readDerChildren(pkcs7Bytes, child.valueStart, child.valueEnd);
      for (const certNode of certNodes.slice(0, 8)) {
        if (certNode.tag === 0x30) {
          certs.push(pkcs7Bytes.subarray(certNode.valueStart - certNode.headerLength, certNode.totalEnd));
        }
      }
      break;
    }
  }

  return certs;
}

function extractCertsFromApkSigningBlock(block: Uint8Array): Array<{
  scheme: 'v2-apk-sig' | 'v3-apk-sig';
  certDer: Uint8Array;
}> {
  const extracted: Array<{ scheme: 'v2-apk-sig' | 'v3-apk-sig'; certDer: Uint8Array }> = [];
  if (block.byteLength < 32) return extracted;

  const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
  // Pairs live between offset 8 and block.byteLength - 24
  let cursor = 8;
  const pairsEnd = block.byteLength - 24;

  while (cursor + 12 <= pairsEnd) {
    const pairLenLow = view.getUint32(cursor, true);
    const pairLenHigh = view.getUint32(cursor + 4, true);
    if (pairLenHigh !== 0 || pairLenLow < 4 || cursor + 8 + pairLenLow > pairsEnd) break;

    const pairId = view.getUint32(cursor + 8, true);
    const valueStart = cursor + 12;
    const valueEnd = cursor + 8 + pairLenLow;

    if (pairId === APK_SIG_SCHEME_V2_ID || pairId === APK_SIG_SCHEME_V3_ID) {
      const scheme = pairId === APK_SIG_SCHEME_V3_ID ? 'v3-apk-sig' : 'v2-apk-sig';
      try {
        // signers: uint32 len -> signer sequence -> signedData (uint32 len) -> digests (skip) -> certificates
        if (valueStart + 4 <= valueEnd) {
          const signersLen = view.getUint32(valueStart, true);
          let sCursor = valueStart + 4;
          const signersEnd = Math.min(valueEnd, sCursor + signersLen);

          while (sCursor + 4 <= signersEnd && extracted.length < 8) {
            const signerLen = view.getUint32(sCursor, true);
            const signerStart = sCursor + 4;
            const signerEnd = Math.min(signersEnd, signerStart + signerLen);
            if (signerStart + 4 <= signerEnd) {
              const signedDataLen = view.getUint32(signerStart, true);
              const sdStart = signerStart + 4;
              const sdEnd = Math.min(signerEnd, sdStart + signedDataLen);

              if (sdStart + 4 <= sdEnd) {
                const digestsLen = view.getUint32(sdStart, true);
                const certsLenOffset = sdStart + 4 + digestsLen;
                if (certsLenOffset + 4 <= sdEnd) {
                  const certsLen = view.getUint32(certsLenOffset, true);
                  let cCursor = certsLenOffset + 4;
                  const certsEnd = Math.min(sdEnd, cCursor + certsLen);
                  while (cCursor + 4 <= certsEnd && extracted.length < 8) {
                    const certLen = view.getUint32(cCursor, true);
                    const certStart = cCursor + 4;
                    const certEnd = Math.min(certsEnd, certStart + certLen);
                    if (certLen > 0 && certEnd === certStart + certLen) {
                      extracted.push({ scheme, certDer: block.subarray(certStart, certEnd) });
                    }
                    cCursor = certEnd;
                  }
                }
              }
            }
            sCursor = signerEnd;
          }
        }
      } catch {
        // Ignore malformed optional signing pair
      }
    }

    cursor = valueEnd;
  }

  return extracted;
}

/**
 * Inspects static APK signing certificate metadata from v1 JAR signature blocks
 * and v2/v3 APK Signing Blocks without executing full cryptographic verification.
 */
export async function inspectApkCertificates(params: {
  certEntries: Array<{ filename: string; bytes: Uint8Array }>;
  apkSigningBlock: Uint8Array | null;
}): Promise<CertificateInspectionSummary> {
  const certificates: CertificateMetadata[] = [];
  const seenFingerprints = new Set<string>();
  const schemesDetected = new Set<string>();
  let parseErrors = 0;

  if (params.apkSigningBlock) {
    const v2v3Certs = extractCertsFromApkSigningBlock(params.apkSigningBlock);
    for (const item of v2v3Certs) {
      schemesDetected.add(item.scheme === 'v3-apk-sig' ? 'APK Signature Scheme v3' : 'APK Signature Scheme v2');
      const parsed = await parseX509CertificateDer(
        item.certDer,
        certificates.length + 1,
        item.scheme === 'v3-apk-sig' ? 'APK Signing Block (v3)' : 'APK Signing Block (v2)',
        item.scheme,
      );
      if (parsed) {
        if (!seenFingerprints.has(parsed.sha256Fingerprint)) {
          seenFingerprints.add(parsed.sha256Fingerprint);
          certificates.push(parsed);
        }
      } else {
        parseErrors += 1;
      }
    }
  }

  for (const entry of params.certEntries) {
    schemesDetected.add('JAR Signing (v1)');
    const derCerts = extractDerCertsFromPkcs7(entry.bytes);
    if (derCerts.length === 0) {
      parseErrors += 1;
    }
    for (const certDer of derCerts) {
      const parsed = await parseX509CertificateDer(
        certDer,
        certificates.length + 1,
        entry.filename,
        'v1-jar',
      );
      if (parsed) {
        if (!seenFingerprints.has(parsed.sha256Fingerprint)) {
          seenFingerprints.add(parsed.sha256Fingerprint);
          certificates.push(parsed);
        }
      } else {
        parseErrors += 1;
      }
    }
  }

  let status: CertificateVerificationStatus = 'not-checked';
  let statusLabel = 'Not checked';

  if (certificates.length > 0) {
    status = 'metadata-inspected-only';
    statusLabel = 'Metadata inspected only';
  } else if (params.certEntries.length > 0 || parseErrors > 0) {
    status = 'invalid-or-unsupported';
    statusLabel = 'Invalid or unsupported';
  } else if (schemesDetected.size > 0) {
    status = 'verification-unavailable';
    statusLabel = 'Verification unavailable';
  }

  return {
    status,
    statusLabel,
    schemesDetected: Array.from(schemesDetected),
    certificateCount: certificates.length,
    certificates,
    limitations: [
      'Certificate metadata is extracted statically from the APK without performing full cryptographic signature verification over all archive entries.',
      'Presence of a certificate or self-signed Android developer certificate does not prove publisher authenticity or malicious intent.',
    ],
  };
}
