import { EnergyRating } from '@uplace/shared';

/**
 * Seuils officiels du DPE (modèle ADEME 2021) pour DÉRIVER une classe en repli,
 * lorsque la lettre n'a pas pu être lue directement dans le PDF.
 *
 * ⚠️ Repli basse confiance : la classe énergie finale d'un DPE est le PLUS MAUVAIS
 * des deux classements (énergie primaire ET émissions GES). On en tient compte ici,
 * mais une valeur lue explicitement doit toujours primer.
 */

// Bornes hautes (incluses) en kWh_EP/m²/an pour la classe énergie primaire.
const ENERGY_UPPER: ReadonlyArray<[EnergyRating, number]> = [
  ['A', 70],
  ['B', 110],
  ['C', 180],
  ['D', 250],
  ['E', 330],
  ['F', 420],
];

// Bornes hautes (incluses) en kgCO₂/m²/an pour la classe GES.
const GES_UPPER: ReadonlyArray<[EnergyRating, number]> = [
  ['A', 6],
  ['B', 11],
  ['C', 30],
  ['D', 50],
  ['E', 70],
  ['F', 100],
];

function classify(
  value: number | null,
  scale: ReadonlyArray<[EnergyRating, number]>,
): EnergyRating | null {
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  for (const [letter, upper] of scale) {
    if (value <= upper) return letter;
  }
  return 'G';
}

export function deriveEnergyClass(
  consumptionKwhM2Year: number | null,
): EnergyRating | null {
  return classify(consumptionKwhM2Year, ENERGY_UPPER);
}

export function deriveGesClass(
  emissionsKgCo2M2Year: number | null,
): EnergyRating | null {
  return classify(emissionsKgCo2M2Year, GES_UPPER);
}

/** Classe énergie DPE = la plus mauvaise (lettre la plus haute) des deux. */
export function worstClass(
  a: EnergyRating | null,
  b: EnergyRating | null,
): EnergyRating | null {
  if (a == null) return b;
  if (b == null) return a;
  return a >= b ? a : b; // 'A' < 'B' < ... < 'G' en ordre lexical
}
