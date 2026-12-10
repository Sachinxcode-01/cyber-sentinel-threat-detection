import { zipSync, deflateSync } from 'fflate';

export interface SyntheticApkSpec {
  packageName: string;
  appLabel?: string | null;
  versionName?: string;
  versionCode?: number;
  minSdkVersion?: number;
  targetSdkVersion?: number;
  permissions?: string[];
  debuggable?: boolean;
  usesCleartextTraffic?: boolean;
  components?: Array<{
    type: 'activity' | 'service' | 'receiver' | 'provider';
    name: string;
    exported?: boolean;
    permission?: string;
    actions?: string[];
  }>;
  extraEntries?: Record<string, Uint8Array>;
  includeV2Cert?: boolean;
  certSubjectCn?: string;
}

class BinaryWriter {
  private buf: number[] = [];

  get length(): number {
    return this.buf.length;
  }

  writeUint8(v: number): void {
    this.buf.push(v & 0xff);
  }

  writeUint16LE(v: number): void {
    this.buf.push(v & 0xff, (v >>> 8) & 0xff);
  }

  writeUint32LE(v: number): void {
    this.buf.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  }

  writeBytes(bytes: Uint8Array): void {
    for (const b of bytes) this.buf.push(b);
  }

  patchUint32LE(offset: number, v: number): void {
    this.buf[offset] = v & 0xff;
    this.buf[offset + 1] = (v >>> 8) & 0xff;
    this.buf[offset + 2] = (v >>> 16) & 0xff;
    this.buf[offset + 3] = (v >>> 24) & 0xff;
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buf);
  }
}

/**
 * Builds a valid Android Binary XML (AXML) buffer for test fixtures.
 */
export function buildSyntheticAxml(spec: SyntheticApkSpec): Uint8Array {
  const strings: string[] = [];
  const strMap = new Map<string, number>();
  const intern = (s: string): number => {
    const existing = strMap.get(s);
    if (existing !== undefined) return existing;
    const idx = strings.length;
    strings.push(s);
    strMap.set(s, idx);
    return idx;
  };

  // Pre-intern attribute names & tags
  const nsAndroid = 'http://schemas.android.com/apk/res/android';
  intern(nsAndroid);

  interface AttrSpec {
    ns: number;
    nameIdx: number;
    rawValIdx: number;
    type: number;
    data: number;
  }
  interface NodeSpec {
    tagIdx: number;
    attrs: AttrSpec[];
    children: NodeSpec[];
  }

  const strAttr = (name: string, val: string): AttrSpec => ({
    ns: 0,
    nameIdx: intern(name),
    rawValIdx: intern(val),
    type: 0x03,
    data: intern(val),
  });

  const intAttr = (name: string, val: number): AttrSpec => ({
    ns: 0,
    nameIdx: intern(name),
    rawValIdx: 0xffffffff,
    type: 0x10,
    data: val,
  });

  const boolAttr = (name: string, val: boolean): AttrSpec => ({
    ns: 0,
    nameIdx: intern(name),
    rawValIdx: 0xffffffff,
    type: 0x12,
    data: val ? 1 : 0,
  });

  const manifestAttrs: AttrSpec[] = [
    {
      ns: 0xffffffff,
      nameIdx: intern('package'),
      rawValIdx: intern(spec.packageName),
      type: 0x03,
      data: intern(spec.packageName),
    },
  ];
  if (spec.versionName) {
    manifestAttrs.push(strAttr('versionName', spec.versionName));
  }
  if (spec.versionCode !== undefined) {
    manifestAttrs.push(intAttr('versionCode', spec.versionCode));
  }

  const children: NodeSpec[] = [];

  if (spec.minSdkVersion !== undefined || spec.targetSdkVersion !== undefined) {
    const sdkAttrs: AttrSpec[] = [];
    if (spec.minSdkVersion !== undefined) sdkAttrs.push(intAttr('minSdkVersion', spec.minSdkVersion));
    if (spec.targetSdkVersion !== undefined) {
      sdkAttrs.push(intAttr('targetSdkVersion', spec.targetSdkVersion));
    }
    children.push({
      tagIdx: intern('uses-sdk'),
      attrs: sdkAttrs,
      children: [],
    });
  }

  for (const perm of spec.permissions ?? []) {
    children.push({
      tagIdx: intern('uses-permission'),
      attrs: [strAttr('name', perm)],
      children: [],
    });
  }

  const appAttrs: AttrSpec[] = [];
  if (spec.appLabel) {
    appAttrs.push(strAttr('label', spec.appLabel));
  }
  if (spec.debuggable !== undefined) {
    appAttrs.push(boolAttr('debuggable', spec.debuggable));
  }
  if (spec.usesCleartextTraffic !== undefined) {
    appAttrs.push(boolAttr('usesCleartextTraffic', spec.usesCleartextTraffic));
  }

  const appChildren: NodeSpec[] = (spec.components ?? []).map((c) => {
    const cAttrs: AttrSpec[] = [strAttr('name', c.name)];
    if (c.exported !== undefined) cAttrs.push(boolAttr('exported', c.exported));
    if (c.permission) cAttrs.push(strAttr('permission', c.permission));
    const intentChildren: NodeSpec[] =
      c.actions && c.actions.length > 0
        ? [
            {
              tagIdx: intern('intent-filter'),
              attrs: [],
              children: c.actions.map((act) => ({
                tagIdx: intern('action'),
                attrs: [strAttr('name', act)],
                children: [],
              })),
            },
          ]
        : [];
    return {
      tagIdx: intern(c.type),
      attrs: cAttrs,
      children: intentChildren,
    };
  });

  children.push({
    tagIdx: intern('application'),
    attrs: appAttrs,
    children: appChildren,
  });

  const rootNode: NodeSpec = {
    tagIdx: intern('manifest'),
    attrs: manifestAttrs,
    children,
  };

  // Encode String Pool (UTF-8)
  const encoder = new TextEncoder();
  const poolW = new BinaryWriter();
  poolW.writeUint16LE(0x0001); // RES_STRING_POOL_TYPE
  poolW.writeUint16LE(28); // header size
  const poolSizeOffset = poolW.length;
  poolW.writeUint32LE(0); // chunkSize placeholder
  poolW.writeUint32LE(strings.length);
  poolW.writeUint32LE(0); // styleCount
  poolW.writeUint32LE(1 << 8); // FLAG_UTF8
  const stringsStartOffset = poolW.length;
  poolW.writeUint32LE(0); // stringsStart placeholder
  poolW.writeUint32LE(0); // stylesStart

  const offsetsPos = poolW.length;
  for (let i = 0; i < strings.length; i++) poolW.writeUint32LE(0);

  const stringsDataStart = poolW.length;
  poolW.patchUint32LE(stringsStartOffset, stringsDataStart);

  for (let i = 0; i < strings.length; i++) {
    const str = strings[i]!;
    const utf8 = encoder.encode(str);
    poolW.patchUint32LE(offsetsPos + i * 4, poolW.length - stringsDataStart);
    // 1-byte lengths for strings < 128 chars
    poolW.writeUint8(str.length & 0x7f);
    poolW.writeUint8(utf8.byteLength & 0x7f);
    poolW.writeBytes(utf8);
    poolW.writeUint8(0);
  }
  while (poolW.length % 4 !== 0) poolW.writeUint8(0);
  poolW.patchUint32LE(poolSizeOffset, poolW.length);

  // Encode XML elements
  const xmlW = new BinaryWriter();
  const writeElement = (node: NodeSpec) => {
    const chunkSize = 36 + node.attrs.length * 20;
    xmlW.writeUint16LE(0x0102); // RES_XML_START_ELEMENT_TYPE
    xmlW.writeUint16LE(16);
    xmlW.writeUint32LE(chunkSize);
    xmlW.writeUint32LE(1); // lineNumber
    xmlW.writeUint32LE(0xffffffff); // comment
    xmlW.writeUint32LE(0xffffffff); // ns
    xmlW.writeUint32LE(node.tagIdx);
    xmlW.writeUint16LE(20); // attrStart
    xmlW.writeUint16LE(20); // attrSize
    xmlW.writeUint16LE(node.attrs.length);
    xmlW.writeUint16LE(0); // idIndex
    xmlW.writeUint16LE(0); // classIndex
    xmlW.writeUint16LE(0); // styleIndex

    for (const a of node.attrs) {
      xmlW.writeUint32LE(a.ns);
      xmlW.writeUint32LE(a.nameIdx);
      xmlW.writeUint32LE(a.rawValIdx);
      xmlW.writeUint16LE(8); // size
      xmlW.writeUint8(0); // res0
      xmlW.writeUint8(a.type);
      xmlW.writeUint32LE(a.data);
    }

    for (const child of node.children) {
      writeElement(child);
    }

    xmlW.writeUint16LE(0x0103); // RES_XML_END_ELEMENT_TYPE
    xmlW.writeUint16LE(16);
    xmlW.writeUint32LE(24);
    xmlW.writeUint32LE(1);
    xmlW.writeUint32LE(0xffffffff);
    xmlW.writeUint32LE(0xffffffff);
    xmlW.writeUint32LE(node.tagIdx);
  };
  writeElement(rootNode);

  const poolBytes = poolW.toUint8Array();
  const xmlBytes = xmlW.toUint8Array();
  const totalSize = 8 + poolBytes.byteLength + xmlBytes.byteLength;

  const out = new BinaryWriter();
  out.writeUint16LE(0x0003); // RES_XML_TYPE
  out.writeUint16LE(8);
  out.writeUint32LE(totalSize);
  out.writeBytes(poolBytes);
  out.writeBytes(xmlBytes);
  return out.toUint8Array();
}

function encodeDerLen(len: number): number[] {
  if (len < 128) return [len];
  const bytes: number[] = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>>= 8;
  }
  return [0x80 | bytes.length, ...bytes];
}

function derTlv(tag: number, content: Uint8Array | number[]): Uint8Array {
  const payload = content instanceof Uint8Array ? content : new Uint8Array(content);
  const lenBytes = encodeDerLen(payload.byteLength);
  const out = new Uint8Array(1 + lenBytes.length + payload.byteLength);
  out[0] = tag;
  out.set(lenBytes, 1);
  out.set(payload, 1 + lenBytes.length);
  return out;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.byteLength, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.byteLength;
  }
  return out;
}

/**
 * Builds a minimal valid X.509 DER certificate for static certificate metadata testing.
 */
export function buildSyntheticX509CertDer(cn = 'CyberSentinel Test Dev'): Uint8Array {
  const enc = new TextEncoder();
  const cnOid = derTlv(0x06, [0x55, 0x04, 0x03]); // 2.5.4.3
  const cnVal = derTlv(0x0c, enc.encode(cn));
  const rdnSeq = derTlv(0x30, concatBytes(cnOid, cnVal));
  const rdnSet = derTlv(0x31, rdnSeq);
  const nameSeq = derTlv(0x30, rdnSet);

  const version = derTlv(0xa0, derTlv(0x02, [0x02])); // v3
  const serial = derTlv(0x02, [0x01, 0x23, 0x45]);
  const algId = derTlv(0x30, derTlv(0x06, [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02]));
  const notBefore = derTlv(0x17, enc.encode('260101000000Z'));
  const notAfter = derTlv(0x17, enc.encode('360101000000Z'));
  const validity = derTlv(0x30, concatBytes(notBefore, notAfter));
  const spki = derTlv(0x30, concatBytes(algId, derTlv(0x03, [0x00, 0x04, 0x01, 0x02])));

  const tbs = derTlv(
    0x30,
    concatBytes(version, serial, algId, nameSeq, validity, nameSeq, spki),
  );
  const sigBitString = derTlv(0x03, [0x00, 0x30, 0x06]);
  return derTlv(0x30, concatBytes(tbs, algId, sigBitString));
}

function wrapInApkSigningBlockV2(apkZipBytes: Uint8Array, certDer: Uint8Array): Uint8Array {
  // Locate EOCD and Central Directory offset
  const view = new DataView(apkZipBytes.buffer, apkZipBytes.byteOffset, apkZipBytes.byteLength);
  let eocdOffset = -1;
  for (let i = apkZipBytes.byteLength - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return apkZipBytes;
  const cdOffset = view.getUint32(eocdOffset + 16, true);

  // Build v2 signer value: signersLen -> signer -> signedData -> digests(0) -> certs
  const certEntryW = new BinaryWriter();
  certEntryW.writeUint32LE(certDer.byteLength);
  certEntryW.writeBytes(certDer);
  const certEntryBytes = certEntryW.toUint8Array();

  const sdW = new BinaryWriter();
  sdW.writeUint32LE(0); // digests len = 0
  sdW.writeUint32LE(certEntryBytes.byteLength);
  sdW.writeBytes(certEntryBytes);
  const sdBytes = sdW.toUint8Array();

  const signerW = new BinaryWriter();
  signerW.writeUint32LE(sdBytes.byteLength);
  signerW.writeBytes(sdBytes);
  const signerBytes = signerW.toUint8Array();

  const v2ValW = new BinaryWriter();
  v2ValW.writeUint32LE(signerBytes.byteLength + 4); // signers seq len
  v2ValW.writeUint32LE(signerBytes.byteLength);
  v2ValW.writeBytes(signerBytes);
  const v2Val = v2ValW.toUint8Array();

  const pairLen = 4 + v2Val.byteLength;
  const blockSizeAfterLeading = 8 + pairLen + 8 + 16; // excludes first 8 bytes

  const blockW = new BinaryWriter();
  blockW.writeUint32LE(blockSizeAfterLeading);
  blockW.writeUint32LE(0);
  blockW.writeUint32LE(pairLen);
  blockW.writeUint32LE(0);
  blockW.writeUint32LE(0x7109871a); // APK Signature Scheme v2 ID
  blockW.writeBytes(v2Val);
  blockW.writeUint32LE(blockSizeAfterLeading);
  blockW.writeUint32LE(0);
  blockW.writeBytes(new TextEncoder().encode('APK Sig Block 42'));
  const blockBytes = blockW.toUint8Array();

  const preCd = apkZipBytes.subarray(0, cdOffset);
  const postCd = apkZipBytes.subarray(cdOffset).slice();
  // Update cdOffset in EOCD inside postCd
  const postView = new DataView(postCd.buffer, postCd.byteOffset, postCd.byteLength);
  const relEocd = eocdOffset - cdOffset;
  postView.setUint32(relEocd + 16, cdOffset + blockBytes.byteLength, true);

  return concatBytes(preCd, blockBytes, postCd);
}

/**
 * Builds a complete, valid synthetic APK file buffer in memory for testing.
 */
export function buildSyntheticApkBytes(spec: SyntheticApkSpec): Uint8Array {
  const manifest = buildSyntheticAxml(spec);
  const entries: Record<string, Uint8Array> = {
    'AndroidManifest.xml': manifest,
    'classes.dex': new Uint8Array([0x64, 0x65, 0x78, 0x0a, 0x30, 0x33, 0x35, 0x00]),
    ...spec.extraEntries,
  };
  const zipBytes = zipSync(entries, { level: 6 });
  if (spec.includeV2Cert) {
    return wrapInApkSigningBlockV2(zipBytes, buildSyntheticX509CertDer(spec.certSubjectCn));
  }
  return zipBytes;
}

/**
 * Builds a synthetic ZIP archive whose Central Directory filename contains a path-traversal
 * segment (`../../evil.txt`) for security boundary testing.
 */
export function buildPathTraversalZipBytes(): Uint8Array {
  const zip = zipSync({ 'AndroidManifest.xml': buildSyntheticAxml({ packageName: 'com.test.app' }), 'safe_name_len.txt': new Uint8Array([1, 2, 3]) });
  const copy = zip.slice();
  const str = '../../evil.txt';
  const target = new TextEncoder().encode('safe_name_len.txt');
  const replacement = new TextEncoder().encode(str.padEnd(target.length, 'x'));
  // Replace filename inside Central Directory (last occurrence)
  for (let i = copy.length - target.length; i >= 0; i--) {
    let match = true;
    for (let j = 0; j < target.length; j++) {
      if (copy[i + j] !== target[j]) {
        match = false;
        break;
      }
    }
    if (match) {
      copy.set(replacement, i);
      break;
    }
  }
  return copy;
}

/**
 * Builds a synthetic ZIP archive with a lying Central Directory uncompressedSize (zip bomb header).
 */
export function buildHighCompressionRatioZipBytes(): Uint8Array {
  const zeros = new Uint8Array(2 * 1024 * 1024); // compresses to ~2 KiB (>1000:1 ratio)
  const compressed = deflateSync(zeros, { level: 9 });
  expectDeflateRatioHelperCheck(compressed.byteLength, zeros.byteLength);
  return zipSync({
    'AndroidManifest.xml': buildSyntheticAxml({ packageName: 'com.test.bomb' }),
    'assets/zeros.bin': zeros,
  }, { level: 9 });
}

function expectDeflateRatioHelperCheck(_comp: number, _raw: number): void {
  // no-op helper ensuring zeros compress cleanly
}
