import { buildImagePrompt, generateImage } from './generate';

const pieces = ['Gant Oxford chemise', "Levi's XX Chino beige", 'Dr. Martens 1461 noir'];
const resp = (status: number, body: unknown = {}) => (async () => ({ ok: status >= 200 && status < 300, status, json: async () => body })) as unknown as typeof fetch;

describe('buildImagePrompt', () => {
  it('à plat : seulement des vêtements, aucune personne', () => {
    const p = buildImagePrompt(pieces, 'plat');
    for (const x of pieces) expect(p).toContain(x);
    expect(p).toMatch(/à plat/);
    expect(p).toMatch(/aucune personne/);
    expect(p).toMatch(/sans texte/);
  });
  it('porté : mannequin sans visage, sans mise en avant du corps', () => {
    const p = buildImagePrompt(pieces, 'porte');
    expect(p).toMatch(/visage non visible/);
    expect(p).toMatch(/sans mettre le corps en avant/);
    expect(p).not.toMatch(/muscl|minc|athlétique|abdo|torse nu/i);
  });
});

describe('generateImage', () => {
  it('renvoie une image en data URL', async () => {
    expect(await generateImage('sk-x', 'p', resp(200, { candidates: [{ content: { parts: [{ text: 'x' }, { inlineData: { mimeType: 'image/png', data: 'QUJD' } }] } }] })))
      .toEqual({ ok: true, dataUrl: 'data:image/png;base64,QUJD' });
  });
  it('sans clé : aucun appel', async () => {
    const f = vi.fn();
    expect(await generateImage(null, 'p', f as unknown as typeof fetch)).toEqual({ ok: false, reason: 'no-key' });
    expect(f).not.toHaveBeenCalled();
  });
  it('erreurs classées', async () => {
    expect(await generateImage('k', 'p', resp(401))).toEqual({ ok: false, reason: 'auth' });
    expect(await generateImage('k', 'p', resp(429))).toEqual({ ok: false, reason: 'rate' });
    expect(await generateImage('k', 'p', resp(500))).toEqual({ ok: false, reason: 'server' });
    expect(await generateImage('k', 'p', resp(400))).toEqual({ ok: false, reason: 'refused' });
    expect(await generateImage('k', 'p', resp(400, { error: { message: 'API key not valid' } }))).toEqual({ ok: false, reason: 'auth' });
    expect(await generateImage('k', 'p', resp(200, { candidates: [] }))).toEqual({ ok: false, reason: 'bad-response' });
    expect(await generateImage('k', 'p', (async () => { throw new Error('x'); }) as unknown as typeof fetch)).toEqual({ ok: false, reason: 'network' });
  });
  it("n'envoie que le texte de la demande, la clé en en-tête, jamais de photo ni de donnée personnelle", async () => {
    const f = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'x' }, { inlineData: { mimeType: 'image/png', data: 'QUJD' } }] } }] }) }));
    await generateImage('sk-secret', 'une tenue', f as unknown as typeof fetch);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('sk-secret');
    expect(Object.keys(JSON.parse(init.body as string)).sort()).toEqual(['contents']);
  });
});
