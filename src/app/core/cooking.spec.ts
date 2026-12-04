import { amount, ing, phrase, renderStep, renderIngredients } from './cooking';

describe('cooking : quantités', () => {
  it("grammes et millilitres : multipliés par les portions, arrondis à 5, en kg / L au-delà de 1000", () => {
    const l = ing('lentilles', 'lentilles corail', 60, 'g');
    expect(amount(l, 4)).toBe('240 g');
    expect(amount(l, 1)).toBe('60 g');
    expect(amount(l, 2)).toBe('120 g');
    expect(amount(ing('farine', 'farine', 62.5, 'g'), 4)).toBe('250 g');
    expect(amount(ing('eau', 'eau', 300, 'ml'), 4)).toBe('1,2 L');
    expect(amount(ing('coco', 'lait de coco', 100, 'ml'), 4)).toBe('400 ml');
  });
  it("pièces : moitiés, pluriel à partir de 2, accord correct", () => {
    const o = ing('oignon', 'oignon', 0.5, 'pièce');
    expect(phrase(o, 4)).toBe('2 oignons');
    expect(phrase(o, 1)).toBe('½ oignon');
    expect(phrase(o, 3)).toBe('1 ½ oignon');
    expect(phrase(ing('oeufs', 'œuf', 1.5, 'pièce'), 4)).toBe('6 œufs');
    expect(phrase(ing('radis', 'radis', 5, 'pièce', 'radis'), 2)).toBe('10 radis');
  });
  it("cuillères, gousses, poignées, élision « d' »", () => {
    expect(phrase(ing('ail', 'ail', 0.5, 'gousse'), 4)).toBe('2 gousses d\'ail');
    expect(phrase(ing('ail', 'ail', 0.5, 'gousse'), 2)).toBe('1 gousse d\'ail');
    expect(phrase(ing('curry', 'curry en poudre', 0.5, 'c. à soupe'), 4)).toBe('2 c. à soupe de curry en poudre');
    expect(phrase(ing('huile', "huile d'olive", 0.5, 'c. à soupe'), 4)).toBe("2 c. à soupe d'huile d'olive");
    expect(phrase(ing('roquette', 'roquette', 1, 'poignée'), 4)).toBe('4 poignées de roquette');
    expect(phrase(ing('sel', 'sel', 0, 'au goût'), 4)).toBe('sel au goût');
    expect(phrase(ing('citron', 'citron', 1, 'filet'), 4)).toBe('un filet de citron');
  });
  it("jamais zéro : une très petite quantité reste au moins ½ ou 5", () => {
    expect(amount(ing('x', 'x', 0.05, 'pièce'), 1)).toBe('½');
    expect(amount(ing('x', 'x', 1, 'g'), 1)).toBe('5 g');
  });
  it("{id} est remplacé par la phrase pour le bon nombre de portions ; liste complète", () => {
    const items = [ing('lentilles', 'lentilles corail', 60, 'g'), ing('oignon', 'oignon', 0.5, 'pièce')];
    expect(renderStep('Rince {lentilles}. Épluche {oignon}.', items, 4)).toBe('Rince 240 g de lentilles corail. Épluche 2 oignons.');
    expect(renderStep('Rince {lentilles}.', items, 2)).toBe('Rince 120 g de lentilles corail.');
    expect(renderIngredients(items, 4)).toEqual(['240 g de lentilles corail', '2 oignons']);
  });
});
