/** Une photo choisie depuis l'accueil, remise à l'écran Repas qui l'analyse (en mémoire seulement : jamais enregistrée). */
let pending: Blob | null = null;
export const handOffPhoto = (f: Blob) => { pending = f; };
export const takePhoto = (): Blob | null => { const f = pending; pending = null; return f; };
