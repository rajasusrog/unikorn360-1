/**
 * UNIKORN360 Search & Brand Intelligence — Cryptographic Vault, OAuth State & SSRF Guards
 * Uses standard Web Crypto API so it executes identically on Cloudflare Pages Functions and Node.js 20+.
 */

import { CANONICAL_SITE_ORIGIN } from './securityPolicy';

const VAULT_PREFIX = 'enc:v1:';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(rawSecret: string): Promise<CryptoKey> {
  const secret = (rawSecret || '').trim();
  if (secret.length < 16) {
    throw new Error('SEARCH_INTELLIGENCE_ENCRYPTION_KEY must be configured with at least 16 characters.');
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function deriveHmacKey(rawSecret: string): Promise<CryptoKey> {
  const secret = (rawSecret || '').trim();
  if (secret.length < 16) {
    throw new Error('OAuth state signing secret must be at least 16 characters.');
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`oauth-state:${secret}`));
  return crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Encrypts a JSON credential payload with AES-256-GCM + random 96-bit IV.
 */
export async function encryptSecretPayload(
  payload: Record<string, unknown>,
  encryptionSecret: string
): Promise<string> {
  const key = await deriveAesKey(encryptionSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext)
  );
  return `${VAULT_PREFIX}${toBase64Url(iv)}.${toBase64Url(ciphertext)}`;
}

/**
 * Decrypts an AES-256-GCM encrypted credential payload.
 */
export async function decryptSecretPayload<T = Record<string, unknown>>(
  encoded: string,
  encryptionSecret: string
): Promise<T> {
  if (!encoded || !encoded.startsWith(VAULT_PREFIX)) {
    throw new Error('Encrypted credential envelope is malformed.');
  }
  const body = encoded.slice(VAULT_PREFIX.length);
  const parts = body.split('.');
  if (parts.length !== 2) {
    throw new Error('Encrypted credential envelope is incomplete.');
  }
  const iv = fromBase64Url(parts[0]);
  const ciphertext = fromBase64Url(parts[1]);
  const key = await deriveAesKey(encryptionSecret);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    ciphertext as BufferSource
  );
  return JSON.parse(new TextDecoder().decode(decrypted)) as T;
}

export interface SignedOAuthStatePayload {
  provider: 'google_search_console' | 'google_analytics_4' | 'bing_webmaster';
  userId: string;
  origin: string;
  includeGa4?: boolean;
  nonce: string;
  iat: number;
  exp: number;
}

/**
 * Signs an OAuth CSRF state token using HMAC-SHA256 with a 10-minute expiration.
 */
export async function signOAuthState(
  input: Omit<SignedOAuthStatePayload, 'nonce' | 'iat' | 'exp'>,
  signingSecret: string,
  ttlSeconds = 600
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const nonceBytes = crypto.getRandomValues(new Uint8Array(12));
  const payload: SignedOAuthStatePayload = {
    ...input,
    nonce: toBase64Url(nonceBytes),
    iat: now,
    exp: now + ttlSeconds
  };
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await deriveHmacKey(signingSecret);
  const signature = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload))
  );
  return `${encodedPayload}.${toBase64Url(signature)}`;
}

/**
 * Verifies an OAuth CSRF state token signature and expiration.
 */
export async function verifyOAuthState(
  stateToken: string,
  signingSecret: string
): Promise<{ valid: true; payload: SignedOAuthStatePayload } | { valid: false; error: string }> {
  if (!stateToken || !stateToken.includes('.')) {
    return { valid: false, error: 'Missing or malformed OAuth state parameter.' };
  }
  const [encodedPayload, encodedSig] = stateToken.split('.');
  if (!encodedPayload || !encodedSig) {
    return { valid: false, error: 'Malformed OAuth state structure.' };
  }
  try {
    const key = await deriveHmacKey(signingSecret);
    const sigBytes = fromBase64Url(encodedSig);
    const verified = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      new TextEncoder().encode(encodedPayload)
    );
    if (!verified) {
      return { valid: false, error: 'OAuth state signature verification failed.' };
    }
    const payload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(encodedPayload))
    ) as SignedOAuthStatePayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now) {
      return { valid: false, error: 'OAuth state token expired. Please restart the connection flow.' };
    }
    if (!payload.userId || !payload.provider) {
      return { valid: false, error: 'OAuth state missing required subject metadata.' };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, error: 'OAuth state could not be validated.' };
  }
}

/**
 * Redacts potential API keys, bearer tokens, refresh tokens, and client secrets from error strings.
 */
export function redactSecretsFromError(message: string): string {
  if (!message) return 'Unknown integration error';
  return message
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/(apikey|api_key|access_token|refresh_token|client_secret|token|key)=([^&\s"']+)/gi, '$1=[REDACTED]')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/ya29\.[0-9A-Za-z\-_]+/g, '[REDACTED_TOKEN]')
    .replace(/1\/\/[0-9A-Za-z\-_]+/g, '[REDACTED_REFRESH_TOKEN]')
    .slice(0, 400);
}

const ALLOWED_CANONICAL_HOSTS = new Set<string>(['www.unikorn360.com', 'unikorn360.com']);

/**
 * Strict SSRF guard: validates that any URL submitted for URL Inspection or technical SEO auditing
 * targets the official UNIKORN360 domain over HTTPS (never loopback, private IPs, or external hosts).
 */
export function validateCanonicalSiteUrl(rawInput: string): {
  valid: true;
  normalizedUrl: string;
  pathname: string;
} | {
  valid: false;
  error: string;
} {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'URL is required.' };
  }

  let candidate = trimmed;
  if (candidate.startsWith('/')) {
    candidate = `${CANONICAL_SITE_ORIGIN}${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, error: 'Invalid URL format. Provide a valid https://www.unikorn360.com/... URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTPS URLs on www.unikorn360.com are permitted.' };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_CANONICAL_HOSTS.has(hostname)) {
    return {
      valid: false,
      error: `Host "${hostname}" is not permitted. Only www.unikorn360.com URLs may be inspected or crawled.`
    };
  }
  if (parsed.username || parsed.password || parsed.port) {
    return { valid: false, error: 'URLs with embedded credentials or custom ports are not permitted.' };
  }

  // Canonicalize apex to www
  const canonicalUrl = `${CANONICAL_SITE_ORIGIN}${parsed.pathname}${parsed.search}`;
  return {
    valid: true,
    normalizedUrl: canonicalUrl,
    pathname: parsed.pathname || '/'
  };
}
