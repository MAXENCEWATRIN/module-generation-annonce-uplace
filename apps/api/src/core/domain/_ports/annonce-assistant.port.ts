import { PropertyType, TransactionType } from '@uplace/shared';

/**
 * Faits factuels transmis à l'assistant pour ancrer l'accroche (aucune donnée perso,
 * pas d'adresse exacte). L'assistant a interdiction d'inventer au-delà de ces faits.
 */
export interface AnnonceHookFacts {
  transactionType: TransactionType;
  propertyType: PropertyType | null;
  livableSurfaceM2: number | null;
  municipality: string | null;
  energyClass: string | null;
  gesClass: string | null;
  /** Location uniquement : true = meublé, false = vide, null = non pertinent. */
  furnished: boolean | null;
}

/** Entrée de génération de l'accroche : consigne libre de l'agent + faits ancrants. */
export interface AnnonceHookInput {
  /** Consigne libre saisie par l'agent immobilier (peut être vide). */
  brief: string;
  facts: AnnonceHookFacts;
}

/**
 * Port (DDD) NEUTRE d'un assistant de rédaction. Volontairement sans référence à un
 * fournisseur/modèle : l'implémentation (adapter d'infrastructure) est interchangeable
 * et choisie par configuration. Ne génère QUE le paragraphe d'accroche.
 *
 * Toujours résilient : renvoie `null` plutôt que de lever (désactivé, mal configuré,
 * indisponible, refus, timeout) → le query-handler retombe sur l'accroche déterministe.
 */
export interface AnnonceAssistant {
  generateHook(input: AnnonceHookInput): Promise<string | null>;
}

export const ANNONCE_ASSISTANT = Symbol('ANNONCE_ASSISTANT');
