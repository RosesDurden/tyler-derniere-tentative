import { makeTestDeps } from '../../testing/helpers';
import { updateMemory, MEMORY_MAX_CHARS } from './memory';
import { sendToCoach } from './session';
import { AiError } from '../ai/client';

async function seed(deps: Awaited<ReturnType<typeof makeTestDeps>>) {
  const t = (s: number) => new Date(2026, 11, 1, 20, 0, s).toISOString();
  await deps.db.addMessage({ id: 'a', sessionId: 's1', role: 'user', text: 'soir dur', createdAt: t(1) });
  await deps.db.addMessage({ id: 'b', sessionId: 's1', role: 'coach', text: 'respire', createdAt: t(2), feedback: 'helped' });
  await deps.db.addMessage({ id: 'c', sessionId: 's1', role: 'user', text: 'bof', createdAt: t(3) });
  await deps.db.addMessage({ id: 'd', sessionId: 's1', role: 'coach', text: 'fais un effort', createdAt: t(4), feedback: 'annoyed' });
}

describe('updateMemory', () => {
  it('inclut les retours dans la demande de résumé', async () => {
    const deps = await makeTestDeps();
    await seed(deps);
    await deps.db.saveMemory('Ancien résumé.', deps.now());
    await updateMemory(deps, 's1');
    const req = deps.ask.mock.calls[0][0];
    expect(req.model).toBe('claude-haiku-5-5');
    const body = JSON.stringify(req.messages);
    expect(body).toContain('[a aidé]');
    expect(body).toContain('[a énervé]');
    expect(body).toContain('Ancien résumé.');
    expect((await deps.db.getMemory())!.summary).toBe('Je suis là.');
  });
  it('le résumé reste borné', async () => {
    const deps = await makeTestDeps();
    await seed(deps);
    deps.ask.mockResolvedValue('x'.repeat(5000));
    await updateMemory(deps, 's1');
    expect((await deps.db.getMemory())!.summary.length).toBeLessThanOrEqual(MEMORY_MAX_CHARS);
  });
  it("une erreur laisse l'ancien résumé et ne lève pas", async () => {
    const deps = await makeTestDeps();
    await seed(deps);
    await deps.db.saveMemory('Ancien.', deps.now());
    deps.ask.mockRejectedValue(new AiError('network'));
    await expect(updateMemory(deps, 's1')).resolves.toBeUndefined();
    expect((await deps.db.getMemory())!.summary).toBe('Ancien.');
  });
  it("rien à résumer si la personne n'a rien écrit", async () => {
    const deps = await makeTestDeps();
    await deps.db.addMessage({ id: 'z', sessionId: 's2', role: 'coach', text: 'x', createdAt: 'a' });
    await updateMemory(deps, 's2');
    await updateMemory(deps, 'vide');
    expect(deps.ask).not.toHaveBeenCalled();
  });
  it('un résumé vide ne remplace pas la mémoire', async () => {
    const deps = await makeTestDeps();
    await seed(deps);
    await deps.db.saveMemory('Ancien.', deps.now());
    deps.ask.mockResolvedValue('   ');
    await updateMemory(deps, 's1');
    expect((await deps.db.getMemory())!.summary).toBe('Ancien.');
  });
  it('le résumé enregistré arrive dans le système de la conversation suivante', async () => {
    const deps = await makeTestDeps();
    await seed(deps);
    deps.ask.mockResolvedValueOnce('Aime marcher.');
    await updateMemory(deps, 's1');
    await sendToCoach(deps, 's2', 'bonsoir');
    expect(deps.ask.mock.calls[1][0].system).toContain('Ce que tu sais de la personne : Aime marcher.');
  });
});
