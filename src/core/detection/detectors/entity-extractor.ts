export interface CoercionEntitiesResult {
  phoneNumbers: string[];
  claimedAgencies: string[];
  badgeOrCaseNumbers: string[];
  languageHints: string[];
}

const PHONE_RE =
  /(?:\+?\d{1,3}[\s-]?)?(?:\(\d{3}\)|\d{3,5})[\s-]?\d{3,5}[\s-]?\d{4}\b|\+91[\s-]?\d{10}\b/g;

const AGENCY_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'CBI', pattern: /\b(?:cbi|central\s+bureau\s+of\s+investigation)\b|सीबीआई/i },
  { label: 'TRAI', pattern: /\b(?:trai|telecom\s+regulatory)\b|ट्राई/i },
  { label: 'FedEx', pattern: /\bfedex\b/i },
  { label: 'DHL / Blue Dart', pattern: /\b(?:dhl|blue\s*dart)\b/i },
  { label: 'Customs', pattern: /\bcustoms(?:\s+(?:department|officer|clearance))?\b/i },
  { label: 'Police / Cyber Cell', pattern: /\b(?:police|cyber\s*cell|crime\s+branch|thana)\b|पुलिस|साइबर\s+सेल/i },
  { label: 'IRS', pattern: /\birs\b/i },
  { label: 'Enforcement Directorate (ED)', pattern: /\b(?:enforcement\s+directorate|ed\s+officer)\b/i },
  { label: 'NCB', pattern: /\b(?:ncb|narcotics\s+control)\b/i },
  { label: 'RBI', pattern: /\b(?:rbi|reserve\s+bank\s+of\s+india)\b/i },
  { label: 'SEBI', pattern: /\bsebi\b/i },
  { label: 'MHA / Interpol', pattern: /\b(?:mha|ministry\s+of\s+home\s+affairs|interpol)\b/i },
  { label: 'Courts / Magistrate', pattern: /\b(?:supreme\s+court|high\s+court|magistrate|virtual\s+court)\b/i },
  { label: 'Income Tax Department', pattern: /\bincome\s+tax(?:\s+department)?\b/i },
];

const CASE_BADGE_RE =
  /\b(?:case|fir|warrant|badge|notice|parcel|docket|reference|ref|complaint|id)\s*(?:no\.?|number|id|#|:)?\s*#?([A-Z]{1,6}[-/]?\d{2,10}(?:[-/][A-Z0-9]{2,8})?|\d{4,10})\b/gi;

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const HINGLISH_HINT_RE =
  /\b(?:turant|giraftar|giraftari|kisi\s+ko\s+mat\s+batana|khata\s+band|paisa\s+bhejo|otp\s+batao|abhi\s+ke\s+abhi|thana|kanooni|karwai|aapka|pakda\s+gaya|mat\s+kaatna|video\s+call\s+par)\b/i;

function maskPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return raw.trim();
  const visibleTail = digits.slice(-4);
  const prefix = raw.trim().startsWith('+') ? `+${digits.slice(0, Math.min(2, digits.length - 6))} ` : '';
  return `${prefix}******${visibleTail}`;
}

/**
 * Extracts agencies, fake case/badge identifiers, phone numbers (masked),
 * and detected script/language hints from suspicious communications.
 */
export function extractCoercionEntities(text: string): CoercionEntitiesResult {
  const phoneSet = new Set<string>();
  PHONE_RE.lastIndex = 0;
  let phoneMatch: RegExpExecArray | null;
  while ((phoneMatch = PHONE_RE.exec(text)) !== null) {
    const digits = phoneMatch[0].replace(/\D/g, '');
    // Ignore short numbers, years, or 12-digit Aadhaar-like strings unless formatted with +/spaces
    if (digits.length >= 10 && digits.length <= 13) {
      phoneSet.add(maskPhoneNumber(phoneMatch[0]));
    }
    if (phoneSet.size >= 6) break;
  }

  const claimedAgencies: string[] = [];
  for (const agency of AGENCY_PATTERNS) {
    if (agency.pattern.test(text)) {
      claimedAgencies.push(agency.label);
    }
  }

  const badgeSet = new Set<string>();
  CASE_BADGE_RE.lastIndex = 0;
  let caseMatch: RegExpExecArray | null;
  while ((caseMatch = CASE_BADGE_RE.exec(text)) !== null) {
    const full = caseMatch[0].replace(/\s+/g, ' ').trim();
    if (full.length >= 4 && full.length <= 40) {
      badgeSet.add(full);
    }
    if (badgeSet.size >= 6) break;
  }

  const languageHints: string[] = [];
  if (/[a-zA-Z]{3,}/.test(text)) languageHints.push('English');
  if (DEVANAGARI_RE.test(text)) languageHints.push('Hindi');
  if (HINGLISH_HINT_RE.test(text)) languageHints.push('Hinglish');

  return {
    phoneNumbers: Array.from(phoneSet),
    claimedAgencies,
    badgeOrCaseNumbers: Array.from(badgeSet),
    languageHints,
  };
}
