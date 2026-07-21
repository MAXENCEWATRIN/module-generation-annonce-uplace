import type {
  ChargeSettlementMode,
  FurnishingType,
  PropertyType,
  TransactionType,
} from '@uplace/shared';

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  SALE: 'Vente',
  RENTAL: 'Location',
};

export const FURNISHING_LABELS: Record<FurnishingType, string> = {
  FURNISHED: 'Meublé',
  UNFURNISHED: 'Vide',
};

export const PROPERTY_LABELS: Record<PropertyType, string> = {
  HOUSE: 'Maison',
  APARTMENT: 'Appartement',
};

export const CHARGE_MODE_LABELS: Record<ChargeSettlementMode, string> = {
  PROVISIONS_WITH_ANNUAL_ADJUSTMENT:
    'Provisions avec régularisation annuelle',
  LUMP_SUM: 'Forfait de charges',
  PERIODIC_PAYMENT_NO_PROVISION: 'Paiement périodique sans provision',
};

export const CHARGE_MODES = Object.keys(
  CHARGE_MODE_LABELS,
) as ChargeSettlementMode[];

/** Marqueur affiché pour une donnée absente/illisible (miroir de @uplace/shared). */
export const PLACEHOLDER = '[À COMPLÉTER]';
