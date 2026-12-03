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

/** « Nano Banana » (Gemini Flash Image). */
export const IMAGE_MODEL = 'gemini-2.5-flash-image';

/** Un seul appel POST à la clé de la personne ; rien n'est enregistré, l'image reste en mémoire. */
export async function generateImage(key: string | null, prompt: string, fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<ImageResult> {
  if (!key) return { ok: false, reason: 'no-key' };
  let res: Response;
  try {
    res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
  } catch {
    return { ok: false, reason: 'network' };
  }
  if (res.status === 400 || res.status === 401 || res.status === 403) {
    // 400 « clé invalide » et refus de contenu se ressemblent : on les distingue par le corps si possible
    if (res.status === 400) { try { const m = JSON.stringify((await res.json())?.error ?? ''); if (/API key|API_KEY/i.test(m)) return { ok: false, reason: 'auth' }; } catch { /* corps illisible */ } return { ok: false, reason: 'refused' }; }
    return { ok: false, reason: 'auth' };
  }
  if (res.status === 429) return { ok: false, reason: 'rate' };
  if (res.status >= 500) return { ok: false, reason: 'server' };
  if (!res.ok) return { ok: false, reason: 'refused' };
  try {
    const parts: any[] = (await res.json())?.candidates?.[0]?.content?.parts ?? [];
    const img = parts.map(p => p?.inlineData ?? p?.inline_data).find(d => d && typeof d.data === 'string');
    const mime = img?.mimeType ?? img?.mime_type ?? 'image/png';
    if (img && /^[A-Za-z0-9+/=]+$/.test(img.data) && /^image\/(png|jpeg|webp)$/.test(mime)) return { ok: true, dataUrl: `data:${mime};base64,${img.data}` };
  } catch { /* tombe sur bad-response */ }
  return { ok: false, reason: 'bad-response' };
}
