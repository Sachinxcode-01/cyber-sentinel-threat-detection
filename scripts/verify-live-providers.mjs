#!/usr/bin/env node
/**
 * Read-only live provider health check for CyberSentinel.
 * Reads .env and .env.local, probes configured external services,
 * and NEVER prints secret keys, tokens, or passwords.
 *
 * Usage: npm run verify:providers
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const nodemailer = require('nodemailer');

function parseEnvFile(path) {
  const out = {};
  if (!fs.existsSync(path)) return out;
  for (const rawLine of fs.readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const env = { ...parseEnvFile('.env'), ...parseEnvFile('.env.local'), ...process.env };
const isConfigured = (v) => Boolean(v && !/REPLACE_WITH_|YOUR_|\[YOUR-/.test(v));

let failed = 0;
let skipped = 0;

async function probe(label, enabled, fn) {
  if (!enabled) {
    skipped += 1;
    console.log(`SKIP  ${label} (not configured)`);
    return;
  }
  const t0 = Date.now();
  try {
    const detail = await fn();
    console.log(`PASS  [${Date.now() - t0}ms] ${label} -> ${detail}`);
  } catch (err) {
    failed += 1;
    console.log(`FAIL  [${Date.now() - t0}ms] ${label} -> ${err?.message || String(err)}`);
  }
}

async function fetchWithTimeout(url, init = {}, timeoutMs = 10000) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const buf = new Uint8Array(await res.arrayBuffer());
  return { status: res.status, buf, text: new TextDecoder().decode(buf) };
}

// 1. Supabase
await probe('Supabase JWKS', isConfigured(env.SUPABASE_JWKS_URL), async () => {
  const r = await fetchWithTimeout(env.SUPABASE_JWKS_URL);
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return `HTTP 200 (keys=${JSON.parse(r.text).keys?.length ?? 0})`;
});

await probe(
  'Supabase Auth & RLS',
  isConfigured(env.NEXT_PUBLIC_SUPABASE_URL) && isConfigured(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  async () => {
    const s = await fetchWithTimeout(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    });
    if (s.status !== 200) throw new Error(`auth settings HTTP ${s.status}`);
    const anon = await fetchWithTimeout(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/scan_history?select=id&limit=1`, {
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}`,
      },
    });
    if (anon.status !== 401 && anon.status !== 403) {
      throw new Error(`expected anon 401/403 on scan_history, got HTTP ${anon.status}`);
    }
    return `auth HTTP 200, anon scan_history blocked (${anon.status})`;
  },
);

// 2. Threat Intelligence APIs
await probe('Google Safe Browsing v5', isConfigured(env.GOOGLE_SAFE_BROWSING_API_KEY || env.GOOGLE_SAFE_BROWSING_KEY), async () => {
  const key = env.GOOGLE_SAFE_BROWSING_API_KEY || env.GOOGLE_SAFE_BROWSING_KEY;
  const digest = createHash('sha256').update('testsafebrowsing.appspot.com/s/phishing.html', 'utf8').digest();
  const prefix = digest.subarray(0, 4).toString('base64');
  const r = await fetchWithTimeout(
    `https://safebrowsing.googleapis.com/v5/hashes:search?hashPrefixes=${encodeURIComponent(prefix)}`,
    { headers: { 'X-Goog-Api-Key': key, Accept: 'application/x-protobuf, application/json' } },
  );
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return `HTTP 200 (fullHashMatch=${Buffer.from(r.buf).includes(digest)})`;
});

await probe('abuse.ch URLhaus', isConfigured(env.URLHAUS_AUTH_KEY), async () => {
  const r = await fetchWithTimeout('https://urlhaus-api.abuse.ch/v1/urls/recent/', {
    headers: { 'Auth-Key': env.URLHAUS_AUTH_KEY, Accept: 'application/json', 'User-Agent': 'CyberSentinel/1.0' },
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return `HTTP 200 (query_status=${JSON.parse(r.text).query_status})`;
});

await probe('abuse.ch MalwareBazaar', isConfigured(env.MALWAREBAZAAR_AUTH_KEY || env.URLHAUS_AUTH_KEY), async () => {
  const r = await fetchWithTimeout('https://mb-api.abuse.ch/api/v1/', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'Auth-Key': env.MALWAREBAZAAR_AUTH_KEY || env.URLHAUS_AUTH_KEY,
      'User-Agent': 'CyberSentinel/1.0',
    },
    body: new URLSearchParams({ query: 'get_info', hash: '0'.repeat(64) }).toString(),
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return `HTTP 200 (query_status=${JSON.parse(r.text).query_status})`;
});

await probe('VirusTotal v3 (Files)', isConfigured(env.VIRUSTOTAL_API_KEY), async () => {
  const eicar = '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f';
  const r = await fetchWithTimeout(`https://www.virustotal.com/api/v3/files/${eicar}`, {
    headers: { 'x-apikey': env.VIRUSTOTAL_API_KEY, Accept: 'application/json' },
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const stats = JSON.parse(r.text).data?.attributes?.last_analysis_stats;
  return `HTTP 200 (malicious=${stats?.malicious ?? 'n/a'})`;
});

await probe('AlienVault OTX', isConfigured(env.ALIENVAULT_OTX_API_KEY), async () => {
  const r = await fetchWithTimeout('https://otx.alienvault.com/api/v1/pulses/subscribed?limit=1', {
    headers: { 'X-OTX-API-KEY': env.ALIENVAULT_OTX_API_KEY, Accept: 'application/json' },
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return `HTTP 200 (results=${JSON.parse(r.text).results?.length ?? 0})`;
});

await probe('Chainabuse v0', isConfigured(env.CHAINABUSE_API_KEY), async () => {
  const r = await fetchWithTimeout(
    'https://api.chainabuse.com/v0/reports?address=1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    {
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${Buffer.from(`${env.CHAINABUSE_API_KEY}:${env.CHAINABUSE_API_KEY}`).toString('base64')}`,
      },
    },
  );
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  return `HTTP 200 (reports=${Array.isArray(j) ? j.length : (j.reports?.length ?? 0)})`;
});

await probe('RDAP (Verisign)', true, async () => {
  const r = await fetchWithTimeout('https://rdap.verisign.com/com/v1/domain/google.com', {
    headers: { Accept: 'application/rdap+json' },
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return 'HTTP 200';
});

// 3. AI Assistant Providers
await probe(`Gemini (${env.GEMINI_MODEL || 'gemini-3.5-flash-lite'})`, isConfigured(env.GEMINI_API_KEY), async () => {
  const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const r = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK only.' }] }],
        generationConfig: { maxOutputTokens: 16, temperature: 0 },
      }),
    },
    12000,
  );
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return 'HTTP 200';
});

await probe(`OpenRouter (${env.OPENROUTER_MODEL || 'openrouter/auto'})`, isConfigured(env.OPENROUTER_API_KEY), async () => {
  const r = await fetchWithTimeout(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'X-Title': 'CyberSentinel',
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL || 'openrouter/auto',
        max_tokens: 16,
        messages: [{ role: 'user', content: 'Reply with OK only.' }],
      }),
    },
    12000,
  );
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return `HTTP 200 (model=${JSON.parse(r.text).model})`;
});

await probe(`OpenAI (${env.OPENAI_MODEL || 'gpt-4o-mini'})`, isConfigured(env.OPENAI_API_KEY), async () => {
  const r = await fetchWithTimeout(
    'https://api.openai.com/v1/chat/completions',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: env.OPENAI_MODEL || 'gpt-4o-mini',
        max_tokens: 16,
        messages: [{ role: 'user', content: 'Reply with OK only.' }],
      }),
    },
    12000,
  );
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return 'HTTP 200';
});

await probe(
  `Ollama (${env.OLLAMA_BASE_URL || 'http://localhost:11434'} / ${env.OLLAMA_MODEL || 'llama3.2'})`,
  isConfigured(env.OLLAMA_API_KEY),
  async () => {
    const base = (env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');
    const r = await fetchWithTimeout(
      `${base}/api/chat`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OLLAMA_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.OLLAMA_MODEL || 'llama3.2',
          stream: false,
          messages: [{ role: 'user', content: 'Reply with OK only.' }],
        }),
      },
      12000,
    );
    if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
    return 'HTTP 200';
  },
);

// 4. Turnstile & SMTP
await probe('Cloudflare Turnstile siteverify', isConfigured(env.TURNSTILE_SECRET), async () => {
  const r = await fetchWithTimeout('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: 'HEALTH_CHECK_DUMMY' }).toString(),
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const codes = JSON.parse(r.text)['error-codes'] || [];
  if (codes.includes('invalid-input-secret') || codes.includes('missing-input-secret')) {
    throw new Error(`invalid secret (${codes.join(', ')})`);
  }
  return 'HTTP 200 (secret accepted)';
});

await probe('SMTP verify (no email sent)', isConfigured(env.SMTP_USER) && isConfigured(env.SMTP_PASS), async () => {
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(env.SMTP_PORT || 465),
    secure: (env.SMTP_SECURE ?? 'true') === 'true',
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS.replace(/\s+/g, '') },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });
  try {
    await transporter.verify();
    return 'OK';
  } finally {
    transporter.close();
  }
});

console.log(`\nSummary: ${failed} failed, ${skipped} skipped.`);
process.exitCode = failed > 0 ? 1 : 0;
