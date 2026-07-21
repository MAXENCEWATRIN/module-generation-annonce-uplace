/**
 * Numéro de DPE. Depuis le modèle ADEME de juillet 2021, il s'agit d'un identifiant
 * de 13 caractères alphanumériques (ex. "2287E0334980E").
 */
export class DpeNumber {
  private static readonly PATTERN = /^[0-9A-Z]{13}$/;

  private constructor(public readonly value: string) {}

  /** Parse/valide ; renvoie null si le format n'est pas reconnu. */
  static parse(raw: string | null | undefined): DpeNumber | null {
    if (raw == null) return null;
    const candidate = raw.trim().toUpperCase().replace(/\s/g, '');
    return DpeNumber.PATTERN.test(candidate) ? new DpeNumber(candidate) : null;
  }
}
