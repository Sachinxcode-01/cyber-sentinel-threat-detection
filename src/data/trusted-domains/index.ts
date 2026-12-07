export interface TrustedBrandEntry {
  brand: string;
  label: string;
  domains: readonly string[];
  aliases: readonly string[];
}

export const TRUSTED_BRANDS: readonly TrustedBrandEntry[] = [
  {
    brand: 'sbi',
    label: 'State Bank of India',
    domains: ['sbi.co.in', 'onlinesbi.sbi'],
    aliases: ['sbi', 'onlinesbi', 'yonosbi'],
  },
  {
    brand: 'hdfc',
    label: 'HDFC Bank',
    domains: ['hdfcbank.com'],
    aliases: ['hdfc', 'hdfcbank'],
  },
  {
    brand: 'icici',
    label: 'ICICI Bank',
    domains: ['icicibank.com'],
    aliases: ['icici', 'icicibank'],
  },
  {
    brand: 'axis',
    label: 'Axis Bank',
    domains: ['axisbank.com'],
    aliases: ['axis', 'axisbank'],
  },
  {
    brand: 'paypal',
    label: 'PayPal',
    domains: ['paypal.com'],
    aliases: ['paypal'],
  },
  {
    brand: 'google',
    label: 'Google',
    domains: ['google.com', 'accounts.google.com', 'play.google.com'],
    aliases: ['google', 'gmail', 'gpay'],
  },
  {
    brand: 'microsoft',
    label: 'Microsoft',
    domains: ['microsoft.com', 'login.microsoftonline.com', 'live.com'],
    aliases: ['microsoft', 'office365', 'outlook'],
  },
  {
    brand: 'apple',
    label: 'Apple',
    domains: ['apple.com', 'icloud.com'],
    aliases: ['apple', 'icloud', 'appleid'],
  },
  {
    brand: 'amazon',
    label: 'Amazon',
    domains: ['amazon.com', 'amazon.in'],
    aliases: ['amazon', 'amzn'],
  },
  {
    brand: 'uidai',
    label: 'UIDAI / Aadhaar',
    domains: ['uidai.gov.in', 'myaadhaar.uidai.gov.in'],
    aliases: ['uidai', 'aadhaar', 'myaadhaar'],
  },
  {
    brand: 'cybercrime',
    label: 'Cyber Crime Portal / Official Gov',
    domains: ['cybercrime.gov.in', 'rbi.org.in', 'incometax.gov.in'],
    aliases: ['cybercrime', 'rbi', 'incometax'],
  },
  {
    brand: 'indiapost',
    label: 'India Post / Courier',
    domains: ['indiapost.gov.in', 'dhl.com', 'fedex.com', 'bluedart.com'],
    aliases: ['indiapost', 'dhl', 'fedex', 'bluedart'],
  },
];

export const URL_SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
  's.id',
  'lnkd.in',
]);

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
] as const;
