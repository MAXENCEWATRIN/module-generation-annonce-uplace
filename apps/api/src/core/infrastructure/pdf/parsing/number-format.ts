/** Utilitaires de normalisation des formats français présents dans un DPE. */

/**
 * Convertit un nombre écrit "à la française" en number.
 * Gère l'espace (et l'espace insécable) comme séparateur de milliers et la virgule décimale.
 * Ex. "1 234,56" -> 1234.56 ; "291" -> 291. Renvoie null si non numérique.
 */
export function frToNumber(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const cleaned = raw
    .replace(/[\s  ]/g, '')
    .replace(/€/g, '') // €
    .replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Convertit une date JJ/MM/AAAA (ou avec . ou -) en ISO AAAA-MM-JJ.
 * Renvoie null si la date est invalide.
 */
export function frDateToIso(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const m = raw.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const day = Number(d);
  const month = Number(mo);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}
