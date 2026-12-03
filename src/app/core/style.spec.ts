import { OCCASIONS, AMBIANCES, outfitFor, shopLinks, look, SITES } from './style';

const BANNED = /corps|ventre|poids|minc|gros|maigr|affin|silhouette|morpho|taille|flatt|cach|camoufl|valeur|calori|musclé|carrure|ép(au|)les larges/i;

describe('style', () => {
  it('une tenue pour chaque occasion × ambiance, 3 à 5 pièces', () => {
    for (const o of OCCASIONS) for (const a of AMBIANCES) {
      const t = outfitFor(o.id, a.id);
      expect(t.pieces.length).toBeGreaterThanOrEqual(3);
      expect(t.pieces.length).toBeLessThanOrEqual(5);
    }
  });
  it('rien sur le corps : ni morphologie, ni taille, ni ce qui « flatte » ou « cache »', () => {
    for (const o of OCCASIONS) for (const a of AMBIANCES) {
      const t = outfitFor(o.id, a.id);
      expect([t.title, t.note, ...t.pieces.map(p => p.name), ...t.pieces.map(p => p.model)].join(' ')).not.toMatch(BANNED);
    }
  });
  it('chaque pièce a un modèle précis (marque + modèle)', () => {
    for (const o of OCCASIONS) for (const a of AMBIANCES) for (const p of outfitFor(o.id, a.id).pieces) expect(p.model.split(' ').length).toBeGreaterThanOrEqual(2);
  });
  it('liens : recherche de la pièce sur deux sites, https, nom encodé', () => {
    const l = shopLinks('chemise oxford bleue');
    expect(l.length).toBe(2);
    for (const x of l) { expect(x.url).toMatch(/^https:\/\//); expect(x.url).toContain('chemise%20oxford%20bleue'); }
  });
  it('occasion inconnue : repli sur le quotidien sobre', () => {
    expect(outfitFor('x' as any, 'y' as any)).toEqual(outfitFor('quotidien', 'sobre'));
  });
});

describe('look (dessin à plat)', () => {
  it('type et couleur déduits du nom', () => {
    expect(look('t-shirt noir uni')).toEqual({ kind: 'top', color: '#1b1b1f' });
    expect(look('chino bleu marine')).toEqual({ kind: 'bottom', color: '#1f2d4d' });
    expect(look('veste de costume sombre').kind).toBe('jacket');
    expect(look('baskets blanches')).toEqual({ kind: 'shoes', color: '#f4f4f2' });
    expect(look('montre simple').kind).toBe('watch');
    expect(look('chaussettes douces').kind).toBe('sock');
  });
  it('toute pièce du catalogue a un type connu et une couleur valide', () => {
    for (const o of OCCASIONS) for (const a of AMBIANCES) for (const p of outfitFor(o.id, a.id).pieces) {
      expect(['top', 'bottom', 'jacket', 'shoes', 'watch', 'sock']).toContain(look(p.name).kind);
      expect(look(p.name).color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe('SITES', () => {
  it('au moins 6 sites, https, sans doublon, sans propos sur le corps', () => {
    expect(SITES.length).toBeGreaterThanOrEqual(6);
    expect(new Set(SITES.map(s => s.url)).size).toBe(SITES.length);
    for (const s of SITES) { expect(s.url).toMatch(/^https:\/\/[a-z0-9.-]+\/([a-z]{2}\/){0,2}$/); expect(s.about).not.toMatch(BANNED); }
  });
});
