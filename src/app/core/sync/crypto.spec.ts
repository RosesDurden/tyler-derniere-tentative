import { decryptText, encryptText } from './crypto';

describe('crypto', () => {
  it('chiffre puis déchiffre ; le clair n\'apparaît pas ; deux chiffrements diffèrent', async () => {
    const a = await encryptText('{"apiKey":"sk-secret"}', 'un mot de passe');
    expect(a).not.toContain('sk-secret');
    expect(await decryptText(a, 'un mot de passe')).toBe('{"apiKey":"sk-secret"}');
    expect(await encryptText('x', 'un mot de passe')).not.toBe(await encryptText('x', 'un mot de passe'));
  });
  it('mauvais mot de passe ou enveloppe abîmée : erreurs distinctes', async () => {
    const a = await encryptText('secret', 'bon mot de passe');
    await expect(decryptText(a, 'autre mot de passe')).rejects.toThrow('sync-wrong-passphrase');
    await expect(decryptText('pas du json', 'x')).rejects.toThrow('sync-format');
    await expect(decryptText('{"v":2}', 'x')).rejects.toThrow('sync-format');
    const e = JSON.parse(a); e.data = e.data.slice(0, -4) + 'AAAA';
    await expect(decryptText(JSON.stringify(e), 'bon mot de passe')).rejects.toThrow('sync-wrong-passphrase');
  });
});
