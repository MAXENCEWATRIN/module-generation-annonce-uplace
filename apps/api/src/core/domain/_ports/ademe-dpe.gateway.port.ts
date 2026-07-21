/**
 * Enregistrement DPE normalisé issu de la base ADEME (champs utiles à l'annonce).
 * Volontairement limité (minimisation des données : on n'expose pas l'adresse exacte,
 * le propriétaire, etc.).
 */
export interface AdemeDpeRecord {
  numeroDpe: string | null;
  /** Date d'établissement au format ISO AAAA-MM-JJ. */
  issueDate: string | null;
  energyClass: string | null;
  gesClass: string | null;
  energyConsumptionKwhM2Year: number | null;
  gesEmissionsKgCo2M2Year: number | null;
  /** Coût annuel total estimé (point unique côté ADEME, pas une fourchette). */
  totalAnnualEnergyCostEur: number | null;
  livableSurfaceM2: number | null;
  municipality: string | null;
  postalCode: string | null;
  /** Type brut ADEME ("maison", "appartement", "immeuble"…). */
  buildingType: string | null;
  /** Énergie de chauffe principale (`type_energie_n1`). */
  mainEnergy: string | null;
  /** Description installation chauffage principale (`description_installation_chauffage_n1`). */
  mainHeatingDescription: string | null;
  /** Énergie de chauffe secondaire (`type_energie_n2`), optionnelle. */
  secondaryEnergy: string | null;
  /** Description installation chauffage secondaire (`description_installation_chauffage_n2`), optionnelle. */
  secondaryHeatingDescription: string | null;
}

/**
 * Port (DDD) d'accès à la base ADEME. Implémenté par un adapter d'infrastructure
 * (AdemeDpeAdapter). Toujours résilient : renvoie null plutôt que de lever
 * (ADEME désactivée, DPE inconnu, indisponible) → l'orchestrateur retombe sur le PDF.
 */
export interface AdemeDpeGateway {
  findByDpeNumber(dpeNumber: string): Promise<AdemeDpeRecord | null>;
}

export const ADEME_DPE_GATEWAY = Symbol('ADEME_DPE_GATEWAY');
