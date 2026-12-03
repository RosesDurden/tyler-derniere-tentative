/** Chiffrement par mot de passe : PBKDF2-SHA256 → AES-GCM 256. Rien n'est stocké : ni mot de passe ni clé dérivée. */
const ITER = 310_000;
const te = new TextEncoder(), td = new TextDecoder();

const b64 = (u: Uint8Array) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function keyFor(pass: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iter }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptText(plain: string, pass: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(pass, salt, ITER);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(plain)));
  return JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data) });
}

/** Lève « sync-format » si l'enveloppe est illisible, « sync-wrong-passphrase » si le mot de passe ne convient pas. */
export async function decryptText(envelope: string, pass: string): Promise<string> {
  let e: any;
  try { e = JSON.parse(envelope); } catch { throw new Error('sync-format'); }
  if (!e || e.v !== 1 || typeof e.salt !== 'string' || typeof e.iv !== 'string' || typeof e.data !== 'string'
    || !Number.isInteger(e.iter) || e.iter < 100_000 || e.iter > 2_000_000) throw new Error('sync-format');
  try {
    const key = await keyFor(pass, unb64(e.salt), e.iter);
    return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) as BufferSource }, key, unb64(e.data) as BufferSource));
  } catch { throw new Error('sync-wrong-passphrase'); }
}
