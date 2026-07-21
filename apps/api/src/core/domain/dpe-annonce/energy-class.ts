import { EnergyRating } from '@uplace/shared';

const RATINGS: readonly EnergyRating[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/** Classe énergétique ou GES (lettre A→G du modèle DPE ADEME 2021). */
export class EnergyClass {
  private constructor(public readonly letter: EnergyRating) {}

  /** Parse une lettre ; renvoie null si absente ou hors A→G (donnée illisible). */
  static parse(raw: string | null | undefined): EnergyClass | null {
    if (raw == null) return null;
    const candidate = raw.trim().toUpperCase();
    return (RATINGS as readonly string[]).includes(candidate)
      ? new EnergyClass(candidate as EnergyRating)
      : null;
  }

  /** Passoire thermique : logement classé F ou G. */
  get isEnergySieve(): boolean {
    return this.letter === 'F' || this.letter === 'G';
  }
}
