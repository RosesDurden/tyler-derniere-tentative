import { pullSync, pushSync, syncNow, autoSyncIfDue, SYNC_FILE } from './gist';
import { makeTestDeps } from '../../testing/helpers';

/** Un faux api.github.com en mémoire. */
function fakeGithub(opts: { status?: number } = {}) {
  const gists = new Map<string, { content: string }>();
  let n = 0;
  const calls: { method: string; path: string; auth: string | null; body: any }[] = [];
  const f = (async (url: string, init: RequestInit = {}) => {
    const path = url.replace('https://api.github.com', '');
    const method = init.method ?? 'GET';
    const h = init.headers as Record<string, string>;
    calls.push({ method, path, auth: h?.['authorization'] ?? null, body: init.body ? JSON.parse(init.body as string) : null });
    const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status });
    if (opts.status) return json({}, opts.status);
    if (method === 'POST' && path === '/gists') { const id = 'g' + ++n; gists.set(id, { content: JSON.parse(init.body as string).files[SYNC_FILE].content }); return json({ id }, 201); }
    if (method === 'GET' && path.startsWith('/gists?')) return json([...gists.keys()].map(id => ({ id, files: { [SYNC_FILE]: {} } })));
    const m = path.match(/^\/gists\/(\w+)$/);
    if (m && !gists.has(m[1])) return json({}, 404);
    if (m && method === 'PATCH') { gists.get(m[1])!.content = JSON.parse(init.body as string).files[SYNC_FILE].content; return json({ id: m[1] }); }
    if (m && method === 'GET') return json({ id: m[1], files: { [SYNC_FILE]: { content: gists.get(m[1])!.content } } });
    return json({}, 500);
  }) as unknown as typeof fetch;
  return { f, gists, calls };
}
const PASS = 'un bon mot de passe';

describe('sync Gist', () => {
  it("envoie un Gist privé chiffré : ni clé, ni repas en clair ; le jeton n'y figure pas", async () => {
    const deps = await makeTestDeps();
    await deps.db.saveSettings({ syncToken: 'ghp_tok', apiKey: 'sk-secret', imageKey: 'sk-img' });
    await deps.db.addMeal({ id: 'm1', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'tortillas', kcalMin: null, kcalMax: null });
    const gh = fakeGithub();
    await pushSync(deps, PASS, gh.f);
    const post = gh.calls.find(c => c.method === 'POST')!;
    expect(post.body.public).toBe(false);
    expect(post.auth).toBe('Bearer ghp_tok');
    const sent = JSON.stringify(post.body);
    for (const secret of ['sk-secret', 'sk-img', 'tortillas', 'ghp_tok']) expect(sent).not.toContain(secret);
    expect((await deps.db.getSettings()).syncGistId).toBe('g1');
  });
  it("un second envoi met à jour le même Gist ; sans id enregistré, il retrouve l'existant au lieu d'en créer un", async () => {
    const deps = await makeTestDeps();
    await deps.db.saveSettings({ syncToken: 't' });
    const gh = fakeGithub();
    await pushSync(deps, PASS, gh.f);
    await pushSync(deps, PASS, gh.f);
    expect(gh.gists.size).toBe(1);
    await deps.db.saveSettings({ syncGistId: null });
    await pushSync(deps, PASS, gh.f);
    expect(gh.gists.size).toBe(1);
  });
  it("récupérer sur un autre appareil rétablit les données ET les clés API", async () => {
    const a = await makeTestDeps();
    await a.db.saveSettings({ syncToken: 't', apiKey: 'sk-secret', imageKey: 'sk-img' });
    await a.db.addMeal({ id: 'm1', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'tortillas', kcalMin: null, kcalMax: null });
    const gh = fakeGithub();
    await pushSync(a, PASS, gh.f);
    const b = await makeTestDeps();
    await b.db.saveSettings({ syncToken: 't' });
    const r = await pullSync(b, PASS, gh.f);
    expect(r.savedAt).toBeTruthy();
    expect((await b.db.listMeals('2026-12-01', '2026-12-01')).map(m => m.text)).toEqual(['tortillas']);
    const s = await b.db.getSettings();
    expect(s).toMatchObject({ apiKey: 'sk-secret', imageKey: 'sk-img', syncToken: 't' });
  });
  it("mauvais mot de passe : rien n'est modifié sur l'appareil", async () => {
    const a = await makeTestDeps();
    await a.db.saveSettings({ syncToken: 't', apiKey: 'sk-a' });
    const gh = fakeGithub();
    await pushSync(a, PASS, gh.f);
    const b = await makeTestDeps();
    await b.db.saveSettings({ syncToken: 't', apiKey: 'sk-b' });
    await b.db.addMeal({ id: 'keep', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'garde-moi', kcalMin: null, kcalMax: null });
    await expect(pullSync(b, 'un autre mot de passe', gh.f)).rejects.toMatchObject({ kind: 'wrong-passphrase' });
    expect((await b.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(1);
    expect((await b.db.getSettings()).apiKey).toBe('sk-b');
  });
  it('sans jeton, mot de passe court, jeton refusé, réseau coupé, rien à récupérer : erreurs nommées', async () => {
    const deps = await makeTestDeps();
    await expect(pushSync(deps, PASS, fakeGithub().f)).rejects.toMatchObject({ kind: 'no-token' });
    await deps.db.saveSettings({ syncToken: 't' });
    await expect(pushSync(deps, 'court', fakeGithub().f)).rejects.toMatchObject({ kind: 'short-pass' });
    await expect(pushSync(deps, PASS, fakeGithub({ status: 401 }).f)).rejects.toMatchObject({ kind: 'auth' });
    await expect(pushSync(deps, PASS, (async () => { throw new TypeError('x'); }) as any)).rejects.toMatchObject({ kind: 'network' });
    await expect(pullSync(deps, PASS, fakeGithub().f)).rejects.toMatchObject({ kind: 'no-gist' });
  });
  it("le Gist enregistré a disparu : un nouvel envoi en recrée un", async () => {
    const deps = await makeTestDeps();
    await deps.db.saveSettings({ syncToken: 't', syncGistId: 'gone' });
    const gh = fakeGithub();
    await pushSync(deps, PASS, gh.f);
    expect(gh.gists.size).toBe(1);
    expect((await deps.db.getSettings()).syncGistId).toBe('g1');
  });

  it("synchroniser : réunit les deux appareils, n'écrase rien, respecte les suppressions, et les deux voient la même chose", async () => {
    const gh = fakeGithub();
    const a = await makeTestDeps(); const b = await makeTestDeps();
    for (const d of [a, b]) await d.db.saveSettings({ syncToken: 't' });
    await a.db.saveSettings({ apiKey: 'sk-a' });
    await a.db.addMeal({ id: 'ma', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'sur a', kcalMin: null, kcalMax: null });
    await a.db.addMeal({ id: 'gone', dayKey: '2026-12-01', createdAt: '2026-12-01T12:05:00.000Z', text: 'à effacer', kcalMin: null, kcalMax: null });
    expect((await syncNow(a, PASS, gh.f)).added).toBe(0);            // premier envoi
    await b.db.addMeal({ id: 'mb', dayKey: '2026-12-01', createdAt: '2026-12-01T13:00:00.000Z', text: 'sur b', kcalMin: null, kcalMax: null });
    const rb = await syncNow(b, PASS, gh.f);
    expect(rb.added).toBe(2);                                        // ma + gone reçus
    expect((await b.db.getSettings()).apiKey).toBe('sk-a');          // clé reprise car absente ici
    await b.db.deleteMeal('gone');
    await syncNow(b, PASS, gh.f);
    await syncNow(a, PASS, gh.f);
    const ids = async (d: typeof a) => (await d.db.listMeals('2026-12-01', '2026-12-01')).map(m => m.id).sort();
    expect(await ids(a)).toEqual(['ma', 'mb']);
    expect(await ids(b)).toEqual(['ma', 'mb']);
  });
  it("synchroniser avec un mauvais mot de passe : rien n'est modifié sur l'appareil", async () => {
    const gh = fakeGithub();
    const a = await makeTestDeps(); const b = await makeTestDeps();
    for (const d of [a, b]) await d.db.saveSettings({ syncToken: 't' });
    await syncNow(a, PASS, gh.f);
    await b.db.addMeal({ id: 'k', dayKey: '2026-12-01', createdAt: '2026-12-01T13:00:00.000Z', text: 'garde', kcalMin: null, kcalMax: null });
    await expect(syncNow(b, 'un autre mot de passe', gh.f)).rejects.toMatchObject({ kind: 'wrong-passphrase' });
    expect((await b.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(1);
  });

  describe('synchronisation automatique', () => {
    it("ne fait rien si désactivée, sans jeton ou sans mot de passe retenu", async () => {
      const deps = await makeTestDeps(); const gh = fakeGithub();
      expect(await autoSyncIfDue(deps, gh.f)).toBe('skipped');
      await deps.db.saveSettings({ syncAuto: true, syncToken: 't' });
      expect(await autoSyncIfDue(deps, gh.f)).toBe('skipped');
      expect(gh.calls.length).toBe(0);
    });
    it("synchronise à l'ouverture, puis pas avant 6 h ; un échec est silencieux", async () => {
      const deps = await makeTestDeps(); const gh = fakeGithub();
      await deps.db.saveSettings({ syncAuto: true, syncToken: 't', syncPass: PASS });
      expect(await autoSyncIfDue(deps, gh.f)).toBe('done');
      const n = gh.calls.length;
      expect(await autoSyncIfDue(deps, gh.f)).toBe('skipped');
      expect(gh.calls.length).toBe(n);
      await deps.db.saveSettings({ syncLastAuto: '2000-01-01T00:00:00.000Z' });
      expect(await autoSyncIfDue(deps, fakeGithub({ status: 401 }).f)).toBe('failed');
    });
  });
});
