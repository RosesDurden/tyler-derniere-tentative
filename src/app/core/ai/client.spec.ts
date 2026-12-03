import { makeAsk, AiError, MODEL_LIGHT, AiRequest } from './client';

const req: AiRequest = { model: MODEL_LIGHT, system: 's', messages: [{ role: 'user', content: 'x' }], maxTokens: 10 };
const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('makeAsk', () => {
  it("appelle l'API avec les bons en-têtes et renvoie le texte", async () => {
    const f = vi.fn().mockResolvedValue(ok({ content: [{ type: 'text', text: 'Bonsoir' }] }));
    const ask = makeAsk(async () => 'sk-test', f);
    expect(await ask(req)).toBe('Bonsoir');
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(init.headers).toMatchObject({
      'x-api-key': 'sk-test', 'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json',
    });
    expect(JSON.parse(init.body)).toMatchObject({ model: MODEL_LIGHT, system: 's', max_tokens: 10 });
  });
  it('sans clé : AiError no-key et aucun appel réseau', async () => {
    const f = vi.fn();
    await expect(makeAsk(async () => null, f)(req)).rejects.toMatchObject({ kind: 'no-key' });
    expect(f).not.toHaveBeenCalled();
  });
  it.each([[401, 'auth'], [403, 'auth'], [429, 'rate'], [500, 'server'], [529, 'server']])(
    'statut %i donne %s', async (status, kind) => {
      const f = vi.fn().mockResolvedValue(ok({}, status));
      await expect(makeAsk(async () => 'k', f)(req)).rejects.toMatchObject({ kind });
    });
  it('fetch qui rejette (TypeError) donne network', async () => {
    const f = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await makeAsk(async () => 'k', f)(req).catch(e => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.kind).toBe('network');
  });
  it('réponse 200 sans bloc texte donne bad-response', async () => {
    const f = vi.fn().mockResolvedValue(ok({ content: [{ type: 'tool_use' }] }));
    await expect(makeAsk(async () => 'k', f)(req)).rejects.toMatchObject({ kind: 'bad-response' });
  });
  it('réponse 200 non JSON donne bad-response', async () => {
    const f = vi.fn().mockResolvedValue(new Response('pas du json', { status: 200 }));
    await expect(makeAsk(async () => 'k', f)(req)).rejects.toMatchObject({ kind: 'bad-response' });
  });
  it('envoie une image en bloc base64 sans toucher au texte', async () => {
    const f = vi.fn().mockResolvedValue(ok({ content: [{ type: 'text', text: 'ok' }] }));
    const r: AiRequest = { ...req, messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } },
      { type: 'text', text: 'Quoi ?' },
    ] }] };
    await makeAsk(async () => 'k', f)(r);
    const body = JSON.parse(f.mock.calls[0][1].body);
    expect(body.messages[0].content[0]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } });
  });
  it("un refus inattendu garde le code et le motif du service (jamais le contenu envoyé)", async () => {
    const f = vi.fn().mockResolvedValue(ok({ error: { type: 'invalid_request_error', message: 'Your credit balance is too low' } }, 400));
    const err = await makeAsk(async () => 'k', f)(req).catch(e => e);
    expect(err).toMatchObject({ kind: 'bad-response', status: 400, detail: 'Your credit balance is too low' });
  });
});
