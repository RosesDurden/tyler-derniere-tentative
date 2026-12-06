import { shoppingList, shoppingText } from './shopping';
import { findRecipe } from '../recipes-gen';
import { Recipe } from '../recipes';

const r = (id: string) => findRecipe(id) as Recipe;

describe('shoppingList', () => {
  it('additionne les quantités des plats et les range par rayon', () => {
    const groups = shoppingList([r('porridge'), r('porridge'), r('smoothie')], 2);
    const all = groups.flatMap(g => g.items.map(i => i.text));
    expect(all).toContain('6 bananes'); // 3 plats × 1 banane × 2 portions
    expect(groups.map(g => g.aisle)).toEqual(expect.arrayContaining(['Fruits et légumes']));
    expect(groups.map(g => g.aisle).indexOf('Fruits et légumes')).toBeLessThan(groups.map(g => g.aisle).indexOf('Épicerie'));
  });
  it('un même ingrédient n\'apparaît qu\'une fois, l\'eau est ignorée, sel et huile vont dans « À vérifier chez toi »', () => {
    const groups = shoppingList([r('curry-lentilles'), r('curry-lentilles'), r('omelette')], 2);
    const texts = groups.flatMap(g => g.items.map(i => i.text));
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.some(t => /^eau/.test(t) || / d'eau$/.test(t))).toBe(false);
    const home = groups.find(g => g.aisle === 'À vérifier chez toi');
    expect(home?.items.map(i => i.text).join(' ')).toMatch(/huile|sel/);
  });
  it('shoppingText omet ce qui est coché', () => {
    const g = shoppingList([r('porridge')], 2);
    const first = g[0].items[0];
    expect(shoppingText(g, new Set([first.key]))).not.toContain(first.text);
    expect(shoppingText(g, new Set())).toContain(first.text);
  });
});
