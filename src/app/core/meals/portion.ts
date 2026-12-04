import { Deps } from '../deps';

const SUFFIX = ' (1 portion)';

/** Les recettes sont écrites pour 4 : un repas noté depuis une recette ne compte qu'une portion. */
export const portionText = (title: string) => (title.trim().endsWith(SUFFIX.trim()) ? title.trim() : title.trim() + SUFFIX);

/** Corrige une fois les repas déjà notés depuis une recette (sans la mention) ; idempotent, aucun chiffre ajouté. */
export async function fixRecipePortions(deps: Deps): Promise<number> {
  const all = await deps.db.listMeals('0000-01-01', '9999-12-31');
  let n = 0;
  for (const m of all) {
    if (!m.recipeId || m.text.endsWith(SUFFIX.trim())) continue;
    await deps.db.updateMeal({ ...m, text: portionText(m.text) });
    n++;
  }
  return n;
}
