import type {
  DetectionFinding,
  DetectorContext,
  ExtractedCryptoAddress,
} from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import { redactSensitiveText } from '@/core/security/redaction';

const UPI_HANDLES = new Set([
  'okaxis',
  'okhdfcbank',
  'okicici',
  'oksbi',
  'ybl',
  'ibl',
  'axl',
  'paytm',
  'upi',
  'apl',
  'fbl',
  'icici',
  'sbi',
  'hdfcbank',
  'kotak',
  'indus',
  'federal',
  'rbl',
  'yesbank',
  'pnb',
  'boi',
  'cnrb',
  'barodampay',
  'airtel',
  'jio',
  'waicici',
  'wasbi',
  'wahdfcbank',
  'pingpay',
  'postbank',
  'fam',
  'slice',
  'jupiteraxis',
  'naviaxis',
  'superyes',
  'pthdfc',
  'ptsbi',
  'ptaxis',
  'ptyes',
]);

const UPI_CANDIDATE_RE = /\b([a-zA-Z0-9._-]{2,64})@([a-zA-Z0-9]{2,24})\b/g;
const IFSC_RE = /\b([A-Z]{4}0[A-Z0-9]{6})\b/g;
const BANK_ACCOUNT_CONTEXT_RE =
  /\b(?:a\/c|acct|account(?:\s+no\.?|\s+number)?|beneficiary(?:\s+account)?)\s*(?:no\.?|number|:|#)?\s*(\d{9,18})\b/gi;

const BTC_LEGACY_RE = /\b([13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g;
const BTC_BECH32_RE = /\b(bc1[ac-hj-np-z02-9]{11,71})\b/gi;
const ETH_RE = /\b(0x[a-fA-F0-9]{40})\b/g;
const TRON_USDT_RE = /\b(T[1-9A-HJ-NP-Za-km-z]{33})\b/g;

// Known publicly documented scam / drainer / burn patterns for offline heuristic checks
const KNOWN_HIGH_RISK_CRYPTO_PREFIXES = [
  '1scam',
  'bc1qscam',
  '0x000000000000000000000000000000000000dead',
  '0xdead',
] as const;

const COERCION_OR_URGENCY_CONTEXT_RE =
  /\b(?:urgent|immediately|within\s+\d+\s+(?:minutes?|hours?)|arrest|warrant|cbi|trai|police|customs|irs|fedex|security\s+deposit|escrow|verification\s+(?:fee|amount|deposit)|fine|penalty|freeze|blocked|kyc|turant|giraftari|paisa\s+bhejo)\b|तुरंत|गिरफ्तारी/i;

export interface FinancialExtractionResult {
  upiIds: string[];
  bankAccounts: string[];
  ifscCodes: string[];
  cryptoAddresses: ExtractedCryptoAddress[];
  findings: DetectionFinding[];
}

function maskAccountNumber(acct: string): string {
  if (acct.length <= 4) return acct;
  return `${'*'.repeat(Math.max(4, acct.length - 4))}${acct.slice(-4)}`;
}

/**
 * Extracts financial handles (UPI IDs, bank accounts, IFSC, BTC/ETH/USDT wallets)
 * and flags payment requests embedded in urgency or coercion texts.
 */
export function extractAndVerifyFinancialHandles(
  text: string,
  hasUrgencyOrCoercionContext: boolean,
  hasProtectiveOrEducationalContext = false,
): FinancialExtractionResult {
  const upiSet = new Set<string>();
  const bankSet = new Set<string>();
  const ifscSet = new Set<string>();
  const cryptoMap = new Map<string, ExtractedCryptoAddress>();
  const findings: DetectionFinding[] = [];

  const isCoerciveContext =
    hasUrgencyOrCoercionContext || COERCION_OR_URGENCY_CONTEXT_RE.test(text);

  UPI_CANDIDATE_RE.lastIndex = 0;
  let upiMatch: RegExpExecArray | null;
  while ((upiMatch = UPI_CANDIDATE_RE.exec(text)) !== null) {
    const psp = (upiMatch[2] ?? '').toLowerCase();
    if (UPI_HANDLES.has(psp)) {
      upiSet.add(upiMatch[0].toLowerCase());
    }
    if (upiSet.size >= 8) break;
  }

  IFSC_RE.lastIndex = 0;
  let ifscMatch: RegExpExecArray | null;
  while ((ifscMatch = IFSC_RE.exec(text)) !== null) {
    ifscSet.add(ifscMatch[1]!);
    if (ifscSet.size >= 6) break;
  }

  BANK_ACCOUNT_CONTEXT_RE.lastIndex = 0;
  let acctMatch: RegExpExecArray | null;
  while ((acctMatch = BANK_ACCOUNT_CONTEXT_RE.exec(text)) !== null) {
    if (acctMatch[1]) {
      bankSet.add(maskAccountNumber(acctMatch[1]));
    }
    if (bankSet.size >= 6) break;
  }

  const addCrypto = (
    currency: ExtractedCryptoAddress['currency'],
    addr: string,
    isUsdtContext: boolean,
  ) => {
    const normalized = addr.toLowerCase();
    const prefixFlag = KNOWN_HIGH_RISK_CRYPTO_PREFIXES.some((p) => normalized.startsWith(p));
    const flagged = prefixFlag || isCoerciveContext;
    if (!cryptoMap.has(addr)) {
      cryptoMap.set(addr, {
        currency: isUsdtContext && currency === 'ETH' ? 'USDT-ERC20' : currency,
        address: addr,
        flagged,
        source: prefixFlag
          ? 'Local Scam Pattern DB'
          : isCoerciveContext
            ? 'Coercion Co-occurrence Heuristic'
            : 'Pattern Extraction',
        reason: prefixFlag
          ? 'Matches known high-risk / drainer address pattern'
          : isCoerciveContext
            ? 'Wallet address embedded inside urgency/coercion payment prompt'
            : undefined,
      });
    }
  };

  const hasUsdtCue = /\busdt|tether|trc20|erc20\b/i.test(text);

  for (const re of [BTC_LEGACY_RE, BTC_BECH32_RE]) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      addCrypto('BTC', m[1]!, false);
      if (cryptoMap.size >= 8) break;
    }
  }

  ETH_RE.lastIndex = 0;
  let ethMatch: RegExpExecArray | null;
  while ((ethMatch = ETH_RE.exec(text)) !== null) {
    addCrypto('ETH', ethMatch[1]!, hasUsdtCue);
    if (cryptoMap.size >= 8) break;
  }

  TRON_USDT_RE.lastIndex = 0;
  let tronMatch: RegExpExecArray | null;
  while ((tronMatch = TRON_USDT_RE.exec(text)) !== null) {
    // Avoid mistaking random uppercase tokens without crypto context unless preceded by wallet/usdt/trc20
    if (/\b(?:usdt|trc20|tron|wallet|crypto|send|pay|address)\b/i.test(text)) {
      addCrypto('USDT-TRC20', tronMatch[1]!, true);
    }
    if (cryptoMap.size >= 8) break;
  }

  const upiIds = Array.from(upiSet);
  const bankAccounts = Array.from(bankSet);
  const ifscCodes = Array.from(ifscSet);
  const cryptoAddresses = Array.from(cryptoMap.values());

  if (!hasProtectiveOrEducationalContext && isCoerciveContext) {
    if (upiIds.length > 0 || (bankAccounts.length > 0 && ifscCodes.length > 0)) {
      const handleSummary = [
        ...upiIds.map((u) => `UPI ${u}`),
        ...bankAccounts.map((b) => `Account ${b}`),
        ...ifscCodes.map((i) => `IFSC ${i}`),
      ]
        .slice(0, 3)
        .join(', ');

      findings.push({
        id: 'FIN-COERCE-001',
        ruleId: 'FIN-COERCE-001',
        signalGroup: 'financial-handle-coercion',
        category: 'financial-fraud',
        title: 'Suspicious payment handle embedded in urgency/coercion text',
        description:
          'Extracts a direct payment destination (UPI ID, bank account, or IFSC) inside a high-pressure or authority-impersonation script — a primary indicator of payment diversion scams.',
        evidence: redactSensitiveText(handleSummary),
        severity: 'high',
        weight: SIGNAL_WEIGHTS['financial-handle-coercion'],
      });
    }

    if (cryptoAddresses.some((c) => c.flagged)) {
      const flagged = cryptoAddresses.filter((c) => c.flagged).slice(0, 2);
      findings.push({
        id: 'FIN-CRYPTO-001',
        ruleId: 'FIN-CRYPTO-001',
        signalGroup: 'crypto-scam-indicator',
        category: 'financial-fraud',
        title: 'Cryptocurrency wallet requested under coercive pressure',
        description:
          'Requests irrevocable crypto transfer (BTC/ETH/USDT) alongside urgency or impersonation tactics.',
        evidence: flagged.map((c) => `${c.currency}: ${c.address}`).join(', '),
        severity: 'critical',
        weight: SIGNAL_WEIGHTS['crypto-scam-indicator'],
      });
    }
  }

  return {
    upiIds,
    bankAccounts,
    ifscCodes,
    cryptoAddresses,
    findings,
  };
}

export function runFinancialVerifier(ctx: DetectorContext): FinancialExtractionResult {
  return extractAndVerifyFinancialHandles(
    ctx.original,
    false,
    ctx.hasProtectiveGuidance || ctx.hasEducationalContext,
  );
}
