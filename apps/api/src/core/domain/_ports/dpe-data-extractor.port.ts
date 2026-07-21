import { ExtractedDpeData, ExtractionContext } from './pdf-dpe-extractor.port.js';

/**
 * Port consommé par l'application : un extracteur "agrégé" qui produit un
 * ExtractedDpeData complet, peu importe les sources sous-jacentes.
 * Implémenté par l'orchestrateur (DpeExtractionChainAdapter, infrastructure/pdf/).
 */
export interface DpeDataExtractor {
  extract(ctx: ExtractionContext): Promise<ExtractedDpeData>;
}

/** Token DI de l'extracteur agrégé. */
export const DPE_DATA_EXTRACTOR = Symbol('DPE_DATA_EXTRACTOR');
