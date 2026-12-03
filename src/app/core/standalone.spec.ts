import { isStandalone } from './persistence';

describe('isStandalone', () => {
  it('installée si display-mode standalone ou navigator.standalone', () => {
    expect(isStandalone({ matchMedia: () => ({ matches: true }) })).toBe(true);
    expect(isStandalone({ matchMedia: () => ({ matches: false }), navigator: { standalone: true } })).toBe(true);
    expect(isStandalone({ matchMedia: () => ({ matches: false }), navigator: {} })).toBe(false);
    expect(isStandalone({})).toBe(false);
  });
});
