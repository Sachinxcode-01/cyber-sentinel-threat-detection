import { ARCHIVE_LIMITS } from '@/core/security/archive-limits';

const RES_STRING_POOL_TYPE = 0x0001;
const RES_TABLE_TYPE = 0x0002;
const RES_XML_TYPE = 0x0003;
const RES_XML_RESOURCE_MAP_TYPE = 0x0180;
const RES_XML_START_ELEMENT_TYPE = 0x0102;
const RES_XML_END_ELEMENT_TYPE = 0x0103;

const RES_TABLE_PACKAGE_TYPE = 0x0200;
const RES_TABLE_TYPE_TYPE = 0x0201;

const FLAG_UTF8 = 1 << 8;

const TYPE_REFERENCE = 0x01;
const TYPE_STRING = 0x03;
const TYPE_INT_DEC = 0x10;
const TYPE_INT_HEX = 0x11;
const TYPE_INT_BOOLEAN = 0x12;

export interface ParsedXmlAttribute {
  name: string;
  resourceId: number | null;
  valueType: number;
  rawString: string | null;
  data: number;
  resolvedString: string | null;
  booleanValue: boolean | null;
  intValue: number | null;
}

export interface ParsedXmlElement {
  tagName: string;
  attributes: ParsedXmlAttribute[];
  children: ParsedXmlElement[];
}

export interface ParsedAndroidManifest {
  ok: true;
  packageName: string | null;
  appLabel: string | null;
  appLabelStatus: 'resolved' | 'resource-ref-unresolved' | 'unavailable';
  versionName: string | null;
  versionCode: number | null;
  minSdkVersion: number | null;
  targetSdkVersion: number | null;
  compileSdkVersion: number | null;
  requestedPermissions: string[];
  declaredFeatures: string[];
  applicationFlags: {
    debuggable: boolean | null;
    allowBackup: boolean | null;
    usesCleartextTraffic: boolean | null;
    testOnly: boolean | null;
  };
  root: ParsedXmlElement;
  warnings: string[];
}

export interface ManifestParseFailure {
  ok: false;
  code: 'CORRUPT_MANIFEST' | 'UNSUPPORTED_MANIFEST';
  error: string;
}

export type ManifestParseOutcome = ParsedAndroidManifest | ManifestParseFailure;

const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
const utf16LeDecoder = new TextDecoder('utf-16le', { fatal: false });

function readLength8(bytes: Uint8Array, offset: number): { value: number; next: number } {
  const first = bytes[offset] ?? 0;
  if ((first & 0x80) === 0) {
    return { value: first, next: offset + 1 };
  }
  const second = bytes[offset + 1] ?? 0;
  return { value: ((first & 0x7f) << 8) | second, next: offset + 2 };
}

function readLength16(view: DataView, offset: number): { value: number; next: number } {
  const first = view.getUint16(offset, true);
  if ((first & 0x8000) === 0) {
    return { value: first, next: offset + 2 };
  }
  const second = view.getUint16(offset + 2, true);
  return { value: ((first & 0x7fff) << 16) | second, next: offset + 4 };
}

function parseStringPool(
  bytes: Uint8Array,
  view: DataView,
  chunkOffset: number,
  chunkSize: number,
): string[] {
  if (chunkSize < 28 || chunkOffset + chunkSize > bytes.byteLength) {
    throw new Error('Truncated AXML string pool header.');
  }

  const headerSize = view.getUint16(chunkOffset + 2, true);
  const stringCount = view.getUint32(chunkOffset + 8, true);
  const flags = view.getUint32(chunkOffset + 16, true);
  const stringsStart = view.getUint32(chunkOffset + 20, true);

  if (stringCount > ARCHIVE_LIMITS.maxStringPoolEntries) {
    throw new Error('String pool entry count exceeds safety limit.');
  }
  if (headerSize < 28 || chunkOffset + stringsStart > chunkOffset + chunkSize) {
    throw new Error('Invalid AXML string pool offsets.');
  }

  const offsetsTableStart = chunkOffset + headerSize;
  const offsetsTableEnd = offsetsTableStart + stringCount * 4;
  if (offsetsTableEnd > chunkOffset + chunkSize) {
    throw new Error('AXML string pool index table exceeds chunk size.');
  }

  const isUtf8 = (flags & FLAG_UTF8) !== 0;
  const stringsBase = chunkOffset + stringsStart;
  const chunkEnd = chunkOffset + chunkSize;
  const result = new Array<string>(stringCount);

  for (let i = 0; i < stringCount; i++) {
    const relOffset = view.getUint32(offsetsTableStart + i * 4, true);
    const pos = stringsBase + relOffset;
    if (pos >= chunkEnd) {
      result[i] = '';
      continue;
    }

    if (isUtf8) {
      const charCountInfo = readLength8(bytes, pos);
      if (charCountInfo.next >= chunkEnd) {
        result[i] = '';
        continue;
      }
      const byteCountInfo = readLength8(bytes, charCountInfo.next);
      const strStart = byteCountInfo.next;
      const strEnd = Math.min(chunkEnd, strStart + byteCountInfo.value);
      result[i] = utf8Decoder.decode(bytes.subarray(strStart, strEnd));
    } else {
      if (pos + 2 > chunkEnd) {
        result[i] = '';
        continue;
      }
      const charCountInfo = readLength16(view, pos);
      const strStart = charCountInfo.next;
      const strEnd = Math.min(chunkEnd, strStart + charCountInfo.value * 2);
      result[i] = utf16LeDecoder.decode(bytes.subarray(strStart, strEnd));
    }
  }

  return result;
}

/**
 * Bounded resolver for `@0x7f...` string resources inside `resources.arsc`.
 * Returns a map from `0x7fPPIIII` resource ID to resolved string when available.
 */
export function extractStringResourcesFromArsc(
  resourcesBytes: Uint8Array | null,
): Map<number, string> {
  const map = new Map<number, string>();
  if (!resourcesBytes || resourcesBytes.byteLength < 12) return map;
  if (resourcesBytes.byteLength > ARCHIVE_LIMITS.maxResourcesBytes) return map;

  try {
    const view = new DataView(
      resourcesBytes.buffer,
      resourcesBytes.byteOffset,
      resourcesBytes.byteLength,
    );
    const rootType = view.getUint16(0, true);
    const rootHeaderSize = view.getUint16(2, true);
    const rootSize = view.getUint32(4, true);
    if (rootType !== RES_TABLE_TYPE || rootSize > resourcesBytes.byteLength || rootHeaderSize < 12) {
      return map;
    }

    let globalStrings: string[] = [];
    let cursor = rootHeaderSize;

    while (cursor + 8 <= rootSize) {
      const chunkType = view.getUint16(cursor, true);
      const chunkHeaderSize = view.getUint16(cursor + 2, true);
      const chunkSize = view.getUint32(cursor + 4, true);
      if (chunkSize < 8 || cursor + chunkSize > rootSize) break;

      if (chunkType === RES_STRING_POOL_TYPE && globalStrings.length === 0) {
        globalStrings = parseStringPool(resourcesBytes, view, cursor, chunkSize);
      } else if (chunkType === RES_TABLE_PACKAGE_TYPE && chunkHeaderSize >= 284) {
        const packageId = view.getUint32(cursor + 8, true) & 0xff;
        let pkgCursor = cursor + chunkHeaderSize;
        const pkgEnd = cursor + chunkSize;

        while (pkgCursor + 8 <= pkgEnd) {
          const subType = view.getUint16(pkgCursor, true);
          const subHeaderSize = view.getUint16(pkgCursor + 2, true);
          const subSize = view.getUint32(pkgCursor + 4, true);
          if (subSize < 8 || pkgCursor + subSize > pkgEnd) break;

          if (subType === RES_TABLE_TYPE_TYPE && subHeaderSize >= 20) {
            const typeId = resourcesBytes[pkgCursor + 8] ?? 0;
            const entryCount = Math.min(view.getUint32(pkgCursor + 12, true), 20_000);
            const entriesStart = view.getUint32(pkgCursor + 16, true);
            const offsetsStart = pkgCursor + subHeaderSize;
            const entriesBase = pkgCursor + entriesStart;

            if (offsetsStart + entryCount * 4 <= pkgEnd && entriesBase <= pkgEnd) {
              for (let entryIdx = 0; entryIdx < entryCount; entryIdx++) {
                const entryOffset = view.getUint32(offsetsStart + entryIdx * 4, true);
                if (entryOffset === 0xffffffff) continue;
                const entryPos = entriesBase + entryOffset;
                if (entryPos + 16 > pkgEnd) continue;

                const entryFlags = view.getUint16(entryPos + 2, true);
                // Only inspect non-complex ResTable_entry (flags & 0x0001 === 0) with Res_value right after
                if ((entryFlags & 0x0001) !== 0) continue;
                const entryHeaderSize = view.getUint16(entryPos, true);
                const valPos = entryPos + entryHeaderSize;
                if (valPos + 8 > pkgEnd) continue;

                const valType = resourcesBytes[valPos + 3] ?? 0;
                const valData = view.getUint32(valPos + 4, true);
                if (valType === TYPE_STRING && valData < globalStrings.length) {
                  const resId = ((packageId & 0xff) << 24) | ((typeId & 0xff) << 16) | (entryIdx & 0xffff);
                  if (!map.has(resId)) {
                    const str = globalStrings[valData];
                    if (str !== undefined && str.length > 0) {
                      map.set(resId, str);
                    }
                  }
                }
              }
            }
          }

          pkgCursor += subSize;
        }
      }

      cursor += chunkSize;
    }
  } catch {
    return map;
  }

  return map;
}

function getAttr(el: ParsedXmlElement, name: string): ParsedXmlAttribute | undefined {
  return el.attributes.find((a) => a.name === name);
}

/**
 * Parses Android Binary XML (`AndroidManifest.xml`) under strict bounds, node count,
 * and nesting depth limits. Rejects plaintext XML or malformed binary chunks cleanly.
 */
export function parseAndroidBinaryManifest(
  manifestBytes: Uint8Array,
  resourcesBytes: Uint8Array | null = null,
): ManifestParseOutcome {
  if (manifestBytes.byteLength < 8 || manifestBytes.byteLength > ARCHIVE_LIMITS.maxManifestBytes) {
    return {
      ok: false,
      code: 'CORRUPT_MANIFEST',
      error: 'AndroidManifest.xml is empty, truncated, or exceeds the 4 MiB limit.',
    };
  }

  const view = new DataView(
    manifestBytes.buffer,
    manifestBytes.byteOffset,
    manifestBytes.byteLength,
  );
  const fileType = view.getUint16(0, true);
  const fileHeaderSize = view.getUint16(2, true);
  const declaredFileSize = view.getUint32(4, true);

  if (fileType !== RES_XML_TYPE) {
    return {
      ok: false,
      code: 'UNSUPPORTED_MANIFEST',
      error:
        'AndroidManifest.xml is not valid Android Binary XML (AXML). Plaintext or obfuscated manifests cannot be parsed.',
    };
  }

  if (
    fileHeaderSize < 8 ||
    declaredFileSize < fileHeaderSize ||
    declaredFileSize > manifestBytes.byteLength
  ) {
    return {
      ok: false,
      code: 'CORRUPT_MANIFEST',
      error: 'AndroidManifest.xml header size or chunk boundaries are invalid.',
    };
  }

  let strings: string[] = [];
  let resourceIds: number[] = [];
  const stack: ParsedXmlElement[] = [];
  let root: ParsedXmlElement | null = null;
  let totalNodes = 0;
  const warnings: string[] = [];

  try {
    let cursor = fileHeaderSize;
    while (cursor + 8 <= declaredFileSize) {
      const chunkType = view.getUint16(cursor, true);
      const chunkHeaderSize = view.getUint16(cursor + 2, true);
      const chunkSize = view.getUint32(cursor + 4, true);

      if (chunkSize < 8 || chunkHeaderSize < 8 || cursor + chunkSize > declaredFileSize) {
        return {
          ok: false,
          code: 'CORRUPT_MANIFEST',
          error: 'Encountered a truncated or out-of-bounds AXML chunk in AndroidManifest.xml.',
        };
      }

      if (chunkType === RES_STRING_POOL_TYPE) {
        strings = parseStringPool(manifestBytes, view, cursor, chunkSize);
      } else if (chunkType === RES_XML_RESOURCE_MAP_TYPE) {
        const mapStart = cursor + chunkHeaderSize;
        const mapEnd = cursor + chunkSize;
        const count = Math.floor((mapEnd - mapStart) / 4);
        resourceIds = new Array<number>(count);
        for (let i = 0; i < count; i++) {
          resourceIds[i] = view.getUint32(mapStart + i * 4, true);
        }
      } else if (chunkType === RES_XML_START_ELEMENT_TYPE) {
        if (chunkSize < 36) {
          return {
            ok: false,
            code: 'CORRUPT_MANIFEST',
            error: 'Truncated XML start-element chunk in AndroidManifest.xml.',
          };
        }

        totalNodes += 1;
        if (totalNodes > ARCHIVE_LIMITS.maxXmlNodes) {
          return {
            ok: false,
            code: 'CORRUPT_MANIFEST',
            error: 'AndroidManifest.xml exceeds maximum XML node limit.',
          };
        }
        if (stack.length >= ARCHIVE_LIMITS.maxXmlDepth) {
          return {
            ok: false,
            code: 'CORRUPT_MANIFEST',
            error: 'AndroidManifest.xml exceeds maximum XML nesting depth.',
          };
        }

        const nameIdx = view.getUint32(cursor + 20, true);
        const attrStart = view.getUint16(cursor + 24, true);
        const attrSize = view.getUint16(cursor + 26, true);
        const attrCount = view.getUint16(cursor + 28, true);

        if (attrCount > 256 || attrSize < 20) {
          return {
            ok: false,
            code: 'CORRUPT_MANIFEST',
            error: 'Invalid XML attribute table in AndroidManifest.xml.',
          };
        }

        const tagName = (nameIdx < strings.length ? strings[nameIdx] : '') ?? '';
        const attributes: ParsedXmlAttribute[] = [];
        const attrsBase = cursor + 16 + attrStart;

        for (let a = 0; a < attrCount; a++) {
          const aOff = attrsBase + a * attrSize;
          if (aOff + 20 > cursor + chunkSize) break;

          const attrNameIdx = view.getUint32(aOff + 4, true);
          const rawValIdx = view.getUint32(aOff + 8, true);
          const valType = manifestBytes[aOff + 15] ?? 0;
          const valData = view.getUint32(aOff + 16, true);

          const attrName = (attrNameIdx < strings.length ? strings[attrNameIdx] : '') ?? '';
          const resId = attrNameIdx < resourceIds.length ? (resourceIds[attrNameIdx] ?? null) : null;
          const rawString = rawValIdx !== 0xffffffff && rawValIdx < strings.length ? (strings[rawValIdx] ?? null) : null;

          let resolvedString: string | null = rawString;
          let booleanValue: boolean | null = null;
          let intValue: number | null = null;

          if (valType === TYPE_STRING && valData < strings.length) {
            resolvedString = strings[valData] ?? rawString;
          } else if (valType === TYPE_INT_BOOLEAN) {
            booleanValue = valData !== 0;
          } else if (valType === TYPE_INT_DEC || valType === TYPE_INT_HEX) {
            intValue = view.getInt32(aOff + 16, true);
          }

          attributes.push({
            name: attrName,
            resourceId: resId,
            valueType: valType,
            rawString,
            data: valData,
            resolvedString,
            booleanValue,
            intValue,
          });
        }

        const element: ParsedXmlElement = {
          tagName,
          attributes,
          children: [],
        };

        const parent = stack[stack.length - 1];
        if (parent) {
          parent.children.push(element);
        } else if (!root) {
          root = element;
        }
        stack.push(element);
      } else if (chunkType === RES_XML_END_ELEMENT_TYPE) {
        if (stack.length > 0) {
          stack.pop();
        }
      }

      cursor += chunkSize;
    }
  } catch (err) {
    return {
      ok: false,
      code: 'CORRUPT_MANIFEST',
      error: err instanceof Error ? err.message : 'Failed to parse AndroidManifest.xml binary structure.',
    };
  }

  if (!root || root.tagName !== 'manifest') {
    return {
      ok: false,
      code: 'CORRUPT_MANIFEST',
      error: 'AndroidManifest.xml does not contain a valid <manifest> root element.',
    };
  }

  const packageName = getAttr(root, 'package')?.resolvedString?.trim() || null;
  const versionName = getAttr(root, 'versionName')?.resolvedString?.trim() || null;
  const versionCodeAttr = getAttr(root, 'versionCode');
  const versionCode = versionCodeAttr?.intValue ?? null;
  const compileSdkVersion = getAttr(root, 'compileSdkVersion')?.intValue ?? null;

  const usesSdk = root.children.find((c) => c.tagName === 'uses-sdk');
  const minSdkVersion = usesSdk ? (getAttr(usesSdk, 'minSdkVersion')?.intValue ?? null) : null;
  const targetSdkVersion = usesSdk ? (getAttr(usesSdk, 'targetSdkVersion')?.intValue ?? null) : null;

  const permissionSet = new Set<string>();
  const featureSet = new Set<string>();

  for (const child of root.children) {
    if (child.tagName === 'uses-permission' || child.tagName === 'uses-permission-sdk-23') {
      const pName = getAttr(child, 'name')?.resolvedString?.trim();
      if (pName) permissionSet.add(pName);
    } else if (child.tagName === 'uses-feature') {
      const fName = getAttr(child, 'name')?.resolvedString?.trim();
      if (fName) featureSet.add(fName);
    }
  }

  const appEl = root.children.find((c) => c.tagName === 'application');
  let appLabel: string | null = null;
  let appLabelStatus: ParsedAndroidManifest['appLabelStatus'] = 'unavailable';

  if (appEl) {
    const labelAttr = getAttr(appEl, 'label');
    if (labelAttr) {
      if (labelAttr.resolvedString) {
        appLabel = labelAttr.resolvedString.trim() || null;
        if (appLabel) appLabelStatus = 'resolved';
      } else if (labelAttr.valueType === TYPE_REFERENCE && labelAttr.data !== 0) {
        const resMap = extractStringResourcesFromArsc(resourcesBytes);
        const lookedUp = resMap.get(labelAttr.data);
        if (lookedUp) {
          appLabel = lookedUp.trim() || null;
          if (appLabel) appLabelStatus = 'resolved';
        } else {
          appLabelStatus = 'resource-ref-unresolved';
          warnings.push(
            `Application label references resource ID 0x${labelAttr.data.toString(16)}, which could not be resolved locally.`,
          );
        }
      }
    }
  }

  const applicationFlags = {
    debuggable: appEl ? (getAttr(appEl, 'debuggable')?.booleanValue ?? null) : null,
    allowBackup: appEl ? (getAttr(appEl, 'allowBackup')?.booleanValue ?? null) : null,
    usesCleartextTraffic: appEl
      ? (getAttr(appEl, 'usesCleartextTraffic')?.booleanValue ?? null)
      : null,
    testOnly: appEl ? (getAttr(appEl, 'testOnly')?.booleanValue ?? null) : null,
  };

  return {
    ok: true,
    packageName,
    appLabel,
    appLabelStatus,
    versionName,
    versionCode,
    minSdkVersion,
    targetSdkVersion,
    compileSdkVersion,
    requestedPermissions: Array.from(permissionSet),
    declaredFeatures: Array.from(featureSet),
    applicationFlags,
    root,
    warnings,
  };
}
