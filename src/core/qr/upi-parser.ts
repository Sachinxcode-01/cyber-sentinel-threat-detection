import type { UpiPayeeInfo } from '@/core/image/types';
import { maskSensitiveValue } from '@/core/qr/payload-classifier';

/**
 * UPI payment QR inspection (§22).
 *
 * Extracts only fields encoded in the payload and labels them as reported,
 * unverified information. Never initiates payments, never requests PINs/OTPs,
 * and never claims account verification.
 */

const SENSITIVE_UPI_KEYS = ['tr', 'tn', 'am', 'cu', 'pa', 'pn', 'mc', 'tid', 'ref', 'url'];

export interface ParsedUpiPayload {
  info: UpiPayeeInfo;
  warnings: string[];
  isWellFormed: boolean;
}

function parseQuery(payload: string): Map<string, string> {
  const map = new Map<string, string>();
  const qIndex = payload.indexOf('?');
  if (qIndex === -1) return map;
  const query = payload.slice(qIndex + 1);
  for (const pair of query.split('&')) {
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const key = decodeURIComponent(pair.slice(0, eq)).toLowerCase();
    const value = decodeURIComponent(pair.slice(eq + 1).replace(/\+/g, ' '));
    map.set(key, value);
  }
  return map;
}

export function parseUpiPayload(raw: string): ParsedUpiPayload {
  const limitations: string[] = [
    'Payee details below are copied from the QR payload itself and are NOT independently verified identity.',
    'CyberSentinel cannot verify UPI account ownership and has not initiated any payment.',
  ];
  const warnings: string[] = [];
  const lower = raw.toLowerCase();

  if (!lower.startsWith('upi://')) {
    return {
      info: { presentKeys: [], limitations },
      warnings: ['Payload does not use the UPI scheme; treating it as a generic payment-related instruction.'],
      isWellFormed: false,
    };
  }

  const params = parseQuery(raw);
  const presentKeys = Array.from(params.keys());
  const payeeAddress = params.get('pa');
  const payeeName = params.get('pn');
  const amountRaw = params.get('am');
  const amount = amountRaw !== undefined ? Number(amountRaw) : undefined;
  const currency = params.get('cu') ?? (amount !== undefined ? 'INR' : undefined);
  const transactionRef = params.get('tr');
  const transactionNote = params.get('tn');

  let isWellFormed = true;
  if (!payeeAddress) {
    isWellFormed = false;
    warnings.push('No payee address (pa) is encoded in this payload — it may be malformed or incomplete.');
  }
  if (amountRaw !== undefined && (Number.isNaN(amount) || (amount as number) < 0)) {
    isWellFormed = false;
    warnings.push('The encoded amount is not a valid non-negative number.');
  }
  if (amount !== undefined && amount > 0) {
    warnings.push(
      `This QR requests a payment of ${currency ?? 'INR'} ${amount}. Verify the amount and payee in your own UPI app before authorizing anything.`,
    );
  }
  if (!amountRaw) {
    warnings.push('No fixed amount is encoded — the payer may be prompted to enter one. Confirm the amount carefully.');
  }

  return {
    info: {
      payeeAddress,
      payeeName,
      amount: amount !== undefined && Number.isFinite(amount) ? amount : undefined,
      currency,
      transactionRef,
      transactionNote,
      presentKeys,
      limitations,
    },
    warnings,
    isWellFormed,
  };
}

/** Safe display values for payee fields (masked where sensitive). */
export function describeUpiForDisplay(info: UpiPayeeInfo): {
  payeeAddressMasked?: string;
  payeeName?: string;
  amountLabel?: string;
} {
  return {
    payeeAddressMasked: info.payeeAddress ? maskSensitiveValue(info.payeeAddress, 'upi') : undefined,
    payeeName: info.payeeName,
    amountLabel:
      info.amount !== undefined
        ? `${info.currency ?? 'INR'} ${info.amount.toFixed(2)}`
        : undefined,
  };
}

export function hasSensitiveUpiKeys(info: UpiPayeeInfo): boolean {
  return info.presentKeys.some((k) => SENSITIVE_UPI_KEYS.includes(k));
}

export const UPI_REFUND_SAFETY_NOTE =
  'You never need to scan a QR code or enter a UPI PIN to receive an ordinary refund or incoming transfer. Anyone asking you to do so is very likely running a scam. See NPCI UPI FAQs: https://www.npci.org.in/what-we-do/upi/faqs';
