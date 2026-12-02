const pad = (n: number) => String(n).padStart(2, '0');
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Clé "AAAA-MM-JJ" en heure locale ; la journée commence à `boundaryHour` (04 h). */
export function dayKey(d: Date, boundaryHour = 4): string {
  const shifted = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() - boundaryHour, d.getMinutes());
  return fmt(shifted);
}

/** Lundi de la semaine du jour (au sens de dayKey). */
export function startOfWeekKey(d: Date): string {
  const [y, m, day] = dayKey(d).split('-').map(Number);
  const local = new Date(y, m - 1, day);
  const sinceMonday = (local.getDay() + 6) % 7;
  return fmt(new Date(y, m - 1, day - sinceMonday));
}

/** Ajoute (ou retire) des jours à une clé "AAAA-MM-JJ". */
export function addDaysKey(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return fmt(new Date(y, m - 1, d + n));
}
