import { requestPersistence } from './persistence';

describe('requestPersistence', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('false si navigator.storage.persist est absent', async () => {
    vi.stubGlobal('navigator', {});
    expect(await requestPersistence()).toBe(false);
  });
  it('true si persist() résout true', async () => {
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.resolve(true) } });
    expect(await requestPersistence()).toBe(true);
  });
  it('false si persist() échoue', async () => {
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.reject(new Error('x')) } });
    expect(await requestPersistence()).toBe(false);
  });
});
