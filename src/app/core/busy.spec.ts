import { installBusy } from './busy';

describe('installBusy', () => {
  let ctl: ReturnType<typeof installBusy>;
  let finish: () => void;
  const realFetch = window.fetch;
  beforeEach(() => {
    document.body.innerHTML = '<button id="go">Go</button><button id="noop">Rien</button>';
    window.fetch = (() => new Promise<Response>(res => { finish = () => res(new Response('{}')); })) as typeof fetch;
    ctl = installBusy({ graceMs: 20, startWindowMs: 200 });
  });
  afterEach(() => { ctl.uninstall(); window.fetch = realFetch; });
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

  it('barre et bouton occupés tant que la requête dure, puis tout disparaît', async () => {
    const go = document.getElementById('go')!;
    go.addEventListener('click', () => { void fetch('/x'); });
    go.click(); await wait(30);
    expect(go.hasAttribute('data-busy')).toBe(true);
    expect(go.getAttribute('aria-busy')).toBe('true');
    expect((document.getElementById('busy-bar') as HTMLElement).hidden).toBe(false);
    finish(); await wait(80);
    expect(go.hasAttribute('data-busy')).toBe(false);
    expect((document.getElementById('busy-bar') as HTMLElement).hidden).toBe(true);
    expect(ctl.pending()).toBe(0);
  });
  it('un bouton qui ne lance aucune requête ne montre aucun chargement', async () => {
    const b = document.getElementById('noop')!;
    b.click(); await wait(260);
    expect(b.hasAttribute('data-busy')).toBe(false);
  });
  it('une requête qui échoue libère aussi le bouton', async () => {
    ctl.uninstall();
    window.fetch = (() => Promise.reject(new Error('net'))) as typeof fetch;
    ctl = installBusy({ graceMs: 20, startWindowMs: 200 });
    const go = document.getElementById('go')!;
    go.addEventListener('click', () => { fetch('/x').catch(() => undefined); });
    go.click(); await wait(120);
    expect(go.hasAttribute('data-busy')).toBe(false);
    expect(ctl.pending()).toBe(0);
  });
});
