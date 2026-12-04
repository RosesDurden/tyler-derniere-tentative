import { Deps } from '../deps';
import { Backup } from '../types';
import { decryptText, encryptText } from './crypto';
import { mergeBackups } from './merge';

export const SYNC_FILE = 'compagnon.enc.json';
export const MIN_PASS = 8;
export type SyncErrorKind = 'no-token' | 'no-gist' | 'short-pass' | 'auth' | 'network' | 'wrong-passphrase' | 'invalid' | 'too-big' | 'server';
export class SyncError extends Error { constructor(public kind: SyncErrorKind) { super(kind); this.name = 'SyncError'; } }

export interface SyncPayload { v: 1; savedAt: string; backup: Backup; apiKey: string | null; imageKey: string | null }
type F = typeof fetch;

/** Données + clés API (jamais le jeton GitHub ni le mot de passe), le tout chiffré avant de quitter le téléphone. */
export async function buildPayload(deps: Deps): Promise<SyncPayload> {
  const s = await deps.db.getSettings();
  return { v: 1, savedAt: deps.now().toISOString(), backup: await deps.db.exportAll(), apiKey: s.apiKey, imageKey: s.imageKey };
}

async function call(token: string, f: F, path: string, init: RequestInit = {}): Promise<any> {
  let res: Response;
  try {
    res = await f('https://api.github.com' + path, { ...init, headers: {
      authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28',
      ...(init.body ? { 'content-type': 'application/json' } : {}),
    } });
  } catch { throw new SyncError('network'); }
  if (res.status === 401 || res.status === 403) throw new SyncError('auth');
  if (res.status === 404) throw new SyncError('no-gist');
  if (!res.ok) throw new SyncError('server');
  try { return await res.json(); } catch { throw new SyncError('server'); }
}

async function findGistId(token: string, f: F): Promise<string | null> {
  for (let page = 1; page <= 5; page++) {
    const list = await call(token, f, `/gists?per_page=100&page=${page}`);
    if (!Array.isArray(list)) throw new SyncError('server');
    const hit = list.find((g: any) => g?.files && g.files[SYNC_FILE]);
    if (hit) return hit.id;
    if (list.length < 100) break;
  }
  return null;
}

async function cfg(deps: Deps, pass: string) {
  const s = await deps.db.getSettings();
  if (!s.syncToken) throw new SyncError('no-token');
  if (pass.length < MIN_PASS) throw new SyncError('short-pass');
  return { token: s.syncToken, gistId: s.syncGistId ?? null };
}

/** Envoie l'état de cet appareil : remplace le contenu du Gist. */
export async function pushSync(deps: Deps, pass: string, f: F = (...a) => fetch(...a)): Promise<{ savedAt: string }> {
  const { token, gistId: known } = await cfg(deps, pass);
  const payload = await buildPayload(deps);
  const content = await encryptText(JSON.stringify(payload), pass);
  const files = { [SYNC_FILE]: { content } };
  let id = known ?? await findGistId(token, f);
  if (id) {
    try { await call(token, f, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) }); }
    catch (e) {
      if (!(e instanceof SyncError && e.kind === 'no-gist')) throw e;
      id = null; // le Gist enregistré n'existe plus : on en recrée un
    }
  }
  if (!id) {
    const made = await call(token, f, '/gists', { method: 'POST', body: JSON.stringify({ description: 'Compagnon du soir (chiffré)', public: false, files }) });
    if (!made?.id) throw new SyncError('server');
    id = made.id as string;
  }
  await deps.db.saveSettings({ syncGistId: id, syncLastPush: payload.savedAt });
  return { savedAt: payload.savedAt };
}

async function fetchRemote(token: string, id: string, pass: string, f: F): Promise<SyncPayload> {
  const gist = await call(token, f, `/gists/${id}`);
  const file = gist?.files?.[SYNC_FILE];
  if (!file) throw new SyncError('no-gist');
  if (file.truncated || typeof file.content !== 'string') throw new SyncError('too-big');
  let payload: any;
  try { payload = JSON.parse(await decryptText(file.content, pass)); }
  catch (e) { throw new SyncError((e as Error).message === 'sync-wrong-passphrase' ? 'wrong-passphrase' : 'invalid'); }
  const keyOk = (k: unknown) => k === null || (typeof k === 'string' && k.length > 0 && k.length < 500);
  if (!payload || payload.v !== 1 || typeof payload.savedAt !== 'string' || !keyOk(payload.apiKey) || !keyOk(payload.imageKey)) throw new SyncError('invalid');
  return payload as SyncPayload;
}

/** Récupère l'état envoyé : remplace les données de cet appareil, et les clés API si elles sont présentes. */
export async function pullSync(deps: Deps, pass: string, f: F = (...a) => fetch(...a)): Promise<{ savedAt: string }> {
  const { token, gistId: known } = await cfg(deps, pass);
  const id = known ?? await findGistId(token, f);
  if (!id) throw new SyncError('no-gist');
  const payload = await fetchRemote(token, id, pass, f);
  try { await deps.db.importAll(payload.backup); } catch { throw new SyncError('invalid'); }
  await deps.db.saveSettings({
    syncGistId: id,
    ...(payload.apiKey ? { apiKey: payload.apiKey } : {}),
    ...(payload.imageKey ? { imageKey: payload.imageKey } : {}),
  });
  return { savedAt: payload.savedAt };
}

/**
 * Un seul geste : récupère ce qui est en ligne, le réunit avec cet appareil (sans rien perdre ni ressusciter ce qui a été supprimé),
 * puis renvoie le tout. Sans rien en ligne encore, c'est un premier envoi. Une clé API déjà présente ici est gardée.
 */
export async function syncNow(deps: Deps, pass: string, f: F = (...a) => fetch(...a)): Promise<{ savedAt: string; added: number }> {
  const { token, gistId: known } = await cfg(deps, pass);
  const id = known ?? await findGistId(token, f);
  let added = 0;
  if (id) {
    let remote: SyncPayload | null = null;
    try { remote = await fetchRemote(token, id, pass, f); }
    catch (e) { if (!(e instanceof SyncError && e.kind === 'no-gist')) throw e; }
    if (remote) {
      const local = await deps.db.exportAll();
      const merged = mergeBackups(local, remote.backup, deps.now());
      added = (merged.meals.length - local.meals.length) + ((merged.sets?.length ?? 0) - (local.sets?.length ?? 0)) + ((merged.wins?.length ?? 0) - (local.wins?.length ?? 0));
      try { await deps.db.importAll(merged); } catch { throw new SyncError('invalid'); }
      const mine = await deps.db.getSettings();
      await deps.db.saveSettings({
        ...(!mine.apiKey && remote.apiKey ? { apiKey: remote.apiKey } : {}),
        ...(!mine.imageKey && remote.imageKey ? { imageKey: remote.imageKey } : {}),
      });
    }
  }
  const { savedAt } = await pushSync(deps, pass, f);
  return { savedAt, added };
}

export const AUTO_SYNC_EVERY_MS = 6 * 3600 * 1000;

/** À l'ouverture : si c'est activé, que jeton et mot de passe sont là, et que la dernière synchro automatique date de plus de 6 h. Silencieux en cas d'échec. */
export async function autoSyncIfDue(deps: Deps, f: F = (...a) => fetch(...a)): Promise<'done' | 'skipped' | 'failed'> {
  const s = await deps.db.getSettings();
  if (!s.syncAuto || !s.syncToken || !s.syncPass) return 'skipped';
  const last = s.syncLastAuto ? Date.parse(s.syncLastAuto) : 0;
  if (deps.now().getTime() - last < AUTO_SYNC_EVERY_MS) return 'skipped';
  try {
    await syncNow(deps, s.syncPass, f);
    await deps.db.saveSettings({ syncLastAuto: deps.now().toISOString() });
    return 'done';
  } catch { return 'failed'; }
}
