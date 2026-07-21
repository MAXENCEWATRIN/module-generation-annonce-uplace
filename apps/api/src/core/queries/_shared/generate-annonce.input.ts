import {
  ChargeSettlementMode,
  FurnishingType,
  TransactionType,
} from '@uplace/shared';

/**
 * Saisie applicative (déjà désérialisée depuis le HTTP) servant d'entrée aux deux
 * query-handlers (generate-annonce, prettify-annonce). Les montants sont des nombres
 * bruts en euros ; la validation métier (présence + positivité) est faite par
 * AnnonceBuilderService.
 */
export interface RentalInput {
  monthlyRentExcludingCharges?: number | null;
  chargesAmount?: number | null;
  chargesSettlementMode?: ChargeSettlementMode | null;
  /** Honoraires TTC agence à la charge du locataire. */
  agencyFeesTtc?: number | null;
  /** Dépôt de garantie (si applicable). */
  securityDeposit?: number | null;
  /** Honoraires TTC état des lieux d'entrée (si applicable). */
  inventoryFeesEntry?: number | null;
}

export interface GenerateAnnonceInput {
  transactionType: TransactionType;
  /** Obligatoire en location. */
  furnishing?: FurnishingType | null;
  /** Obligatoire en location. */
  rental?: RentalInput | null;
  /** N° DPE saisi (optionnel) — sinon résolu depuis le PDF pour l'appel ADEME. */
  numeroDpe?: string | null;
  /**
   * Métadonnées de rédaction (prettify uniquement) : non renseignées -> crochets à
   * compléter manuellement dans le texte généré. N'entrent pas dans le DTO structuré.
   */
  agentName?: string | null;
  agencyName?: string | null;
}
