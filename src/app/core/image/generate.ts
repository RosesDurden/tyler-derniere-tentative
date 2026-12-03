export type ImageMode = 'plat' | 'porte';
export type ImageResult = { ok: true; dataUrl: string } | { ok: false; reason: 'no-key' | 'auth' | 'rate' | 'server' | 'refused' | 'bad-response' | 'network' };

/** Le prompt ne contient que la liste des vêtements : jamais de photo, de mesure ni de donnée personnelle. */
export function buildImagePrompt(pieces: readonly string[], mode: ImageMode): string {
  const list = pieces.join(', ');
  const common = 'Photo de mode propre, lumière douce, fond uni clair, sans texte, sans logo visible.';
  return mode === 'plat'
    ? `Tenue posée à plat, vue de dessus, avec ces pièces : ${list}. Il n'y a aucune personne, aucun mannequin. ${common}`
    : `Une personne porte cette tenue : ${list}. Cadrée du cou aux genoux, visage non visible, posture naturelle et détendue, vêtements portés avec aisance, sans mettre le corps en avant. ${common}`;
}

/** Un seul appel POST à la clé de la personne ; rien n'est enregistré, l'image reste en mémoire. */
export async function generateImage(key: string | null, prompt: string, fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<ImageResult> {
  if (!key) return { ok: false, reason: 'no-key' };
  let res: Response;
  try {
    res = await fetchImpl('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-1', prompt, n: 1, size: '1024x1024', quality: 'low' }),
    });
  } catch {
    return { ok: false, reason: 'network' };
  }
  if (res.status === 401 || res.status === 403) return { ok: false, reason: 'auth' };
  if (res.status === 429) return { ok: false, reason: 'rate' };
  if (res.status >= 500) return { ok: false, reason: 'server' };
  if (!res.ok) return { ok: false, reason: 'refused' };
  try {
    const b64 = (await res.json())?.data?.[0]?.b64_json;
    if (typeof b64 === 'string' && /^[A-Za-z0-9+/=]+$/.test(b64)) return { ok: true, dataUrl: `data:image/png;base64,${b64}` };
  } catch { /* tombe sur bad-response */ }
  return { ok: false, reason: 'bad-response' };
}
