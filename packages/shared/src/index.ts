/**
 * Contrats partagés back ↔ front.
 *
 * Ces types décrivent la "forme" exacte des données échangées avec l'API.
 * Aucun runtime ici : uniquement des types / enums / constantes.
 */

export const PLACEHOLDER = '[À COMPLÉTER]' as const;
export type Placeholder = typeof PLACEHOLDER;

/** Lettres de classement énergétique et GES du DPE (modèle ADEME 2021). */
export type EnergyRating = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export type TransactionType = 'SALE' | 'RENTAL';

export type FurnishingType = 'FURNISHED' | 'UNFURNISHED';

export type PropertyType = 'HOUSE' | 'APARTMENT';

/**
 * Mode de règlement des charges locatives (art. 23 loi 89-462).
 * - PROVISIONS_WITH_ANNUAL_ADJUSTMENT : provisions pour charges avec régularisation annuelle
 * - LUMP_SUM : forfait de charges (sans régularisation)
 * - PERIODIC_PAYMENT_NO_PROVISION : paiement périodique sans provision
 */
export type ChargeSettlementMode =
  | 'PROVISIONS_WITH_ANNUAL_ADJUSTMENT'
  | 'LUMP_SUM'
  | 'PERIODIC_PAYMENT_NO_PROVISION';

/** Montant en euros. */
export interface MoneyDto {
  amount: number;
  currency: 'EUR';
}

/**
 * Informations locatives légalement obligatoires (location uniquement).
 * Référence : loi n° 89-462 + décret encadrement annonces de location.
 */
export interface RentalInfoDto {
  furnishing: FurnishingType;
  /** Loyer mensuel hors charges. */
  monthlyRentExcludingCharges: MoneyDto;
  charges: {
    amount: MoneyDto;
    settlementMode: ChargeSettlementMode;
  };
  /** Dépôt de garantie (si applicable). */
  securityDeposit: MoneyDto | null;
  /** Honoraires TTC agence à la charge du locataire. */
  agencyFeesTtc: MoneyDto;
  /** Honoraires TTC pour l'état des lieux d'entrée (si applicable). */
  inventoryFeesTtc: MoneyDto | null;
}

/**
 * Données du bien extraites du DPE.
 * Champ `null` = absent ou illisible dans le PDF (→ `[À COMPLÉTER]` en prettify).
 */
export interface PropertyDto {
  propertyType: PropertyType | null;
  /** Surface habitable en m². */
  livableSurfaceM2: number | null;
  municipality: string | null;
  /** Énergie de chauffe principale (ADEME `type_energie_n1`). */
  mainEnergy: string | null;
  /** Description de l'installation de chauffage principale (`description_installation_chauffage_n1`). */
  mainHeatingDescription: string | null;
  /** Énergie de chauffe secondaire, si présente (`type_energie_n2`). */
  secondaryEnergy: string | null;
  /** Description de l'installation de chauffage secondaire, si présente (`description_installation_chauffage_n2`). */
  secondaryHeatingDescription: string | null;
}

/** Performance énergétique extraite du DPE. */
export interface EnergyPerformanceDto {
  dpeNumber: string | null;
  /** Date de réalisation du DPE (ISO 8601, AAAA-MM-JJ). */
  issueDate: string | null;
  energyClass: EnergyRating | null;
  /** Consommation en kWh/m²/an. */
  energyConsumptionKwhM2Year: number | null;
  gesClass: EnergyRating | null;
  /** Émissions en kg CO₂/m²/an. */
  gesEmissionsKgCo2M2Year: number | null;
  /** Coût annuel d'énergie estimé — borne basse. */
  annualEnergyCostMinEur: number | null;
  /** Coût annuel d'énergie estimé — borne haute. */
  annualEnergyCostMaxEur: number | null;
  /** Année de référence des prix de l'énergie. */
  energyPriceReferenceYear: number | null;
  /** Vrai si le logement est une passoire thermique (classe F ou G). */
  isEnergySieve: boolean | null;
}

/** DTO complet renvoyé par l'endpoint classique. */
export interface AnnonceDto {
  transactionType: TransactionType;
  property: PropertyDto;
  energyPerformance: EnergyPerformanceDto;
  /** Présent uniquement pour une location. */
  rental: RentalInfoDto | null;
}

/** Réponse de l'endpoint prettify. */
export interface PrettyAnnonceDto {
  text: string;
}

/**
 * Corps d'erreur métier, format Problem Details (RFC 9457).
 * `code`/`title` identifient le type de problème ; `detail` porte le message précis ;
 * les membres d'extension (ex. `missingFields`, `resource`) varient selon l'erreur.
 */
export interface ProblemDetailsDto {
  code: string;
  status: number;
  title: string;
  detail: string;
  timestamp: string;
  [extensionMember: string]: unknown;
}
