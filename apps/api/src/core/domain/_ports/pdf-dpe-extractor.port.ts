import { EnergyRating, PropertyType } from '@uplace/shared';

/**
 * Champ extrait avec son indice de confiance.
 * Permet à l'orchestrateur d'arbitrer entre plusieurs sources :
 * pour un même champ, la valeur de plus forte confiance l'emporte.
 */
export interface ExtractedField<T> {
  /** null = absent ou illisible. */
  value: T | null;
  /** Confiance dans [0, 1]. 0 quand value est null. */
  confidence: number;
  /** Technique ayant produit la valeur (ex. "text-layer"). */
  source?: string;
  /** Fragment brut d'où provient la valeur (debug / traçabilité). */
  raw?: string;
}

/** Ensemble complet des champs qu'on cherche à extraire d'un rapport DPE. */
export interface ExtractedDpeData {
  dpeNumber: ExtractedField<string>;
  /** Date de réalisation au format ISO AAAA-MM-JJ. */
  issueDate: ExtractedField<string>;
  energyClass: ExtractedField<EnergyRating>;
  energyConsumptionKwhM2Year: ExtractedField<number>;
  gesClass: ExtractedField<EnergyRating>;
  gesEmissionsKgCo2M2Year: ExtractedField<number>;
  annualEnergyCostMinEur: ExtractedField<number>;
  annualEnergyCostMaxEur: ExtractedField<number>;
  energyPriceReferenceYear: ExtractedField<number>;
  propertyType: ExtractedField<PropertyType>;
  livableSurfaceM2: ExtractedField<number>;
  municipality: ExtractedField<string>;
  mainEnergy: ExtractedField<string>;
  mainHeatingDescription: ExtractedField<string>;
  secondaryEnergy: ExtractedField<string>;
  secondaryHeatingDescription: ExtractedField<string>;
}

export type ExtractedFieldKey = keyof ExtractedDpeData;

/** Document PDF à analyser (en mémoire — module stateless, aucune écriture disque/BDD). */
export interface PdfDocument {
  buffer: Buffer;
  filename?: string;
}

/**
 * Contexte d'extraction passé à chaque source.
 * Permet de gérer des sources non-PDF (ADEME, qui a besoin du n° DPE et non des octets).
 */
export interface ExtractionContext {
  pdf: PdfDocument;
  /** N° DPE résolu en amont (saisie utilisateur ou scan PDF) ; null si introuvable. */
  dpeNumber: string | null;
  /** Cache de la couche texte pdf-parse (rempli par le résolveur, réutilisé par T1). */
  rawText?: string;
}

/**
 * Port (DDD) : une SOURCE d'extraction de données DPE.
 *
 * Implémentations :
 *  - T3 : API ADEME (source primaire — layout-independent)
 *  - T1 : couche texte PDF + ancres/regex (repli)
 *
 * Futures (mêmes signatures, à enregistrer dans DPE_SOURCE_EXTRACTORS) :
 *  - T2 : extraction positionnelle (coordonnées x/y)
 *  - T4 : QR code · T5 : métadonnées · T6 : OCR
 */
export interface DpeSourceExtractor {
  /** Identifiant lisible de la source (ex. "ademe", "text-layer"). */
  readonly technique: string;

  /** Indique si la source peut traiter ce contexte (sinon elle est ignorée). */
  supports(ctx: ExtractionContext): Promise<boolean>;

  /** Extrait tout ou partie des champs. Les champs non gérés sont omis. */
  extract(ctx: ExtractionContext): Promise<Partial<ExtractedDpeData>>;
}

/** Token DI : tableau ordonné des sources (priorité = ordre du tableau). */
export const DPE_SOURCE_EXTRACTORS = Symbol('DPE_SOURCE_EXTRACTORS');

/** Construit un ExtractedDpeData entièrement vide (tous champs null, confiance 0). */
export function emptyExtractedDpeData(): ExtractedDpeData {
  const empty = <T>(): ExtractedField<T> => ({ value: null, confidence: 0 });
  return {
    dpeNumber: empty(),
    issueDate: empty(),
    energyClass: empty(),
    energyConsumptionKwhM2Year: empty(),
    gesClass: empty(),
    gesEmissionsKgCo2M2Year: empty(),
    annualEnergyCostMinEur: empty(),
    annualEnergyCostMaxEur: empty(),
    energyPriceReferenceYear: empty(),
    propertyType: empty(),
    livableSurfaceM2: empty(),
    municipality: empty(),
    mainEnergy: empty(),
    mainHeatingDescription: empty(),
    secondaryEnergy: empty(),
    secondaryHeatingDescription: empty(),
  };
}
