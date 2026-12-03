import { Deps } from '../deps';
import { AiError, AiErrorKind, MODEL_LIGHT } from '../ai/client';

const SYSTEM =
  "Tu vois la photo d'un repas. Liste les aliments que tu reconnais, en français, au plus 12, sans quantité, sans jugement, " +
  'sans commentaire. Réponds UNIQUEMENT par un JSON de la forme {"aliments":["…","…"]}. Si tu ne reconnais rien, {"aliments":[]}.';

export type FoodsResult = { ok: true; foods: string[] } | { ok: false; reason: AiErrorKind | 'invalid'; status?: number; detail?: string };
export interface FoodItem { name: string; ok: boolean; fix: string; qty: number }
export const MAX_QTY = 20;
export const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)));

export function parseFoods(raw: string): string[] | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const a = JSON.parse(m[0])?.aliments;
    if (!Array.isArray(a)) return null;
    return a.filter((x): x is string => typeof x === 'string').map(x => x.trim()).filter(Boolean).slice(0, 12);
  } catch { return null; }
}

/** La photo n'est ni conservée ni enregistrée : elle part avec cette seule requête. */
export async function identifyFoods(deps: Deps, jpegBase64: string): Promise<FoodsResult> {
  try {
    const raw = await deps.ask({
      model: MODEL_LIGHT, system: SYSTEM, maxTokens: 300,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpegBase64 } },
        { type: 'text', text: 'Quels aliments vois-tu ?' },
      ] }],
    });
    const foods = parseFoods(raw);
    return foods ? { ok: true, foods } : { ok: false, reason: 'invalid' };
  } catch (e) {
    return e instanceof AiError ? { ok: false, reason: e.kind, status: e.status, detail: e.detail } : { ok: false, reason: 'invalid' };
  }
}

/** Coché = bien reconnu ; sinon la correction tapée remplace ; sinon l'élément est laissé de côté. Plusieurs : « 3 × tortilla ». */
export function foodsToText(items: FoodItem[], extra: string): string {
  const parts = items
    .map(i => ({ label: i.ok ? i.name : i.fix.trim(), qty: clampQty(i.qty) }))
    .filter(i => i.label)
    .map(i => (i.qty > 1 ? `${i.qty} × ${i.label}` : i.label));
  const more = extra.trim();
  return [...parts, ...(more ? [more] : [])].join(', ');
}

/** Réduit la photo (≈1024 px, JPEG) avant l'envoi : plus léger, moins cher, rien d'autre n'est conservé. */
export async function fileToJpegBase64(file: Blob, maxSide = 1024): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  const url = c.toDataURL('image/jpeg', 0.8);
  return url.slice(url.indexOf(',') + 1);
}
