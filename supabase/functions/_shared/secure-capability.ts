// Encrypted, authenticated, purpose-bound email capabilities. Never accept unsigned legacy parameters.
const enc = new TextEncoder();
function encode(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function decode(s: string): Uint8Array {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
}
async function key(secret: string, purpose: string) {
  if (!secret) throw new Error('Capability signing is not configured');
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${purpose}\u0000${secret}`));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function sealCapability(payload: Record<string, unknown>, secret: string, purpose: string, ttl = 7 * 86400, now = Date.now()) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = enc.encode(JSON.stringify({ ...payload, exp: Math.floor(now / 1000) + ttl }));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(purpose) }, await key(secret, purpose), body);
  return `${encode(iv)}.${encode(new Uint8Array(cipher))}`;
}
export async function openCapability(token: string, secret: string, purpose: string, now = Date.now()): Promise<Record<string, unknown> | null> {
  if (!token || token.length > 64000) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const iv = decode(parts[0]);
    if (iv.length !== 12) return null;
    const body = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(iv), additionalData: enc.encode(purpose) }, await key(secret, purpose), new Uint8Array(decode(parts[1])));
    const data = JSON.parse(new TextDecoder().decode(body));
    if (!data || !Number.isFinite(data.exp) || data.exp <= Math.floor(now / 1000)) return null;
    return data;
  } catch { return null; }
}
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export const privateHtmlHeaders = {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
};
