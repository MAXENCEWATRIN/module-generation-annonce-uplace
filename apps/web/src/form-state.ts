import type {
  ChargeSettlementMode,
  FurnishingType,
  TransactionType,
} from '@uplace/shared';

/** État du formulaire — montants en chaînes (champs <input>). */
export interface FormState {
  transactionType: TransactionType;
  furnishing: FurnishingType;
  monthlyRentExcludingCharges: string;
  chargesAmount: string;
  chargesSettlementMode: ChargeSettlementMode;
  agencyFeesTtc: string;
  securityDeposit: string;
  inventoryFeesEntry: string;
  /** N° DPE optionnel (sinon résolu depuis le PDF) — utilisé pour l'appel ADEME. */
  numeroDpe: string;
  /** Optionnels (texte prettify uniquement) : vides -> crochets à compléter manuellement. */
  agentName: string;
  agencyName: string;
  /** Assistant de rédaction (texte prettify uniquement) : accroche générée par l'IA. */
  useAssistant: boolean;
  assistantBrief: string;
}

export const INITIAL_FORM: FormState = {
  transactionType: 'SALE',
  furnishing: 'UNFURNISHED',
  monthlyRentExcludingCharges: '',
  chargesAmount: '',
  chargesSettlementMode: 'PROVISIONS_WITH_ANNUAL_ADJUSTMENT',
  agencyFeesTtc: '',
  securityDeposit: '',
  inventoryFeesEntry: '',
  numeroDpe: '',
  agentName: '',
  agencyName: '',
  useAssistant: false,
  assistantBrief: '',
};

/**
 * Construit le multipart/form-data envoyé à l'API.
 * Les champs locatifs ne sont ajoutés qu'en location et seulement s'ils sont saisis ;
 * la validation des obligations légales reste côté serveur (erreur métier HTTP 400).
 */
export function buildFormData(state: FormState, file: File): FormData {
  const fd = new FormData();
  fd.append('dpe', file);
  fd.append('transactionType', state.transactionType);
  appendIfSet(fd, 'numeroDpe', state.numeroDpe);
  appendIfSet(fd, 'agentName', state.agentName);
  appendIfSet(fd, 'agencyName', state.agencyName);

  // Assistant de rédaction : pertinent seulement pour le texte prettify (ignoré par le DTO).
  if (state.useAssistant) {
    fd.append('useAssistant', 'true');
    appendIfSet(fd, 'assistantBrief', state.assistantBrief);
  }

  if (state.transactionType === 'RENTAL') {
    fd.append('furnishing', state.furnishing);
    appendIfSet(fd, 'monthlyRentExcludingCharges', state.monthlyRentExcludingCharges);
    appendIfSet(fd, 'chargesAmount', state.chargesAmount);
    fd.append('chargesSettlementMode', state.chargesSettlementMode);
    appendIfSet(fd, 'agencyFeesTtc', state.agencyFeesTtc);
    appendIfSet(fd, 'securityDeposit', state.securityDeposit);
    appendIfSet(fd, 'inventoryFeesEntry', state.inventoryFeesEntry);
  }

  return fd;
}

function appendIfSet(fd: FormData, key: string, value: string): void {
  const trimmed = value.trim();
  if (trimmed.length > 0) fd.append(key, trimmed);
}
