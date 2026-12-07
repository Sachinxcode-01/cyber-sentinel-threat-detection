import bankingData from './banking.json';
import governmentData from './government.json';
import metadata from './metadata.json';
import technologyData from './technology.json';
import shortenersData from '../url-shorteners.json';

export interface TrustedBrandEntry {
  brand: string;
  label: string;
  organization: string;
  category: string;
  domains: readonly string[];
  aliases: readonly string[];
  verificationSource: string;
  lastReviewed: string;
}

interface RawBrandRecord {
  brand: string;
  organization: string;
  category: string;
  domains: string[];
  aliases: string[];
  verificationSource: string;
  lastReviewed: string;
}

function normalizeEntries(records: RawBrandRecord[]): TrustedBrandEntry[] {
  return records.map((r) => ({
    brand: r.brand,
    label: r.organization,
    organization: r.organization,
    category: r.category,
    domains: r.domains,
    aliases: r.aliases,
    verificationSource: r.verificationSource,
    lastReviewed: r.lastReviewed,
  }));
}

export const TRUSTED_DOMAIN_DATASET_META = metadata;

export const TRUSTED_BRANDS: readonly TrustedBrandEntry[] = [
  ...normalizeEntries(bankingData.entries),
  ...normalizeEntries(governmentData.entries),
  ...normalizeEntries(technologyData.entries),
];

export const URL_SHORTENER_DOMAINS = new Set<string>(shortenersData.domains);

export const URL_SHORTENER_DATASET_VERSION = shortenersData.version;

export const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'buzz',
  'click',
  'loan',
  'win',
  'gq',
  'tk',
  'ml',
  'cf',
  'ga',
  'work',
  'support',
  'vip',
  'icu',
  'cfd',
  'sbs',
]);

export const RISKY_DOWNLOAD_EXTENSIONS = [
  '.apk',
  '.exe',
  '.msi',
  '.scr',
  '.bat',
  '.cmd',
  '.vbs',
  '.ps1',
  '.dmg',
  '.pkg',
  '.ipa',
] as const;

export const DECEPTIVE_PATH_KEYWORDS = [
  'login',
  'signin',
  'verify',
  'kyc',
  'update',
  'suspend',
  'unlock',
  'reward',
  'claim',
  'refund',
  'secure',
  'auth',
  'wallet',
  'billing',
  'reset-password',
  'password',
] as const;

export const REDIRECT_QUERY_KEYS = new Set([
  'redirect',
  'redirect_uri',
  'redirect_url',
  'next',
  'url',
  'target',
  'dest',
  'destination',
  'continue',
  'return',
  'return_to',
  'returnto',
  'callback',
  'redir',
  'goto',
  'forward',
]);
