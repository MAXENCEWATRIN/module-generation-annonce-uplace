import { Inject, Injectable } from '@nestjs/common';
import { DpeDataExtractor } from '../../domain/_ports/dpe-data-extractor.port.js';
import {
  DpeSourceExtractor,
  DPE_SOURCE_EXTRACTORS,
  emptyExtractedDpeData,
  ExtractedDpeData,
  ExtractedField,
  ExtractedFieldKey,
  ExtractionContext,
} from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { DpeNumberResolver } from './dpe-number.resolver.js';

/** Champs jugés indispensables → si tous présents avec confiance suffisante, on court-circuite. */
const REQUIRED_FIELDS: ExtractedFieldKey[] = [
  'energyClass',
  'energyConsumptionKwhM2Year',
  'gesClass',
  'gesEmissionsKgCo2M2Year',
  'propertyType',
  'livableSurfaceM2',
  'municipality',
];
const SUFFICIENT_CONFIDENCE = 0.7;

/**
 * Adapter implémentant le port DpeDataExtractor : orchestrateur d'extraction
 * (priorité = ordre des sources injectées : ADEME → T1 → T2…).
 *
 *  1. résout le n° DPE (saisie ou scan PDF) ;
 *  2. exécute les sources dans l'ordre, fusion par confiance (meilleure gagne) ;
 *  3. court-circuite dès que les champs requis sont couverts (évite le PDF lourd si ADEME a suffi).
 *
 * Ajouter/retirer une source = jouer sur DPE_SOURCE_EXTRACTORS. Aucun changement ici.
 */
@Injectable()
export class DpeExtractionChainAdapter implements DpeDataExtractor {
  constructor(
    @Inject(DPE_SOURCE_EXTRACTORS)
    private readonly sources: DpeSourceExtractor[],
    private readonly numberResolver: DpeNumberResolver,
  ) {}

  async extract(ctx: ExtractionContext): Promise<ExtractedDpeData> {
    const resolved = await this.numberResolver.resolve(ctx);
    const enriched: ExtractionContext = {
      ...ctx,
      dpeNumber: resolved.dpeNumber,
      rawText: resolved.rawText ?? ctx.rawText,
    };

    const merged = emptyExtractedDpeData();
    if (enriched.dpeNumber) {
      merged.dpeNumber = {
        value: enriched.dpeNumber,
        confidence: 0.6,
        source: 'resolver',
      };
    }

    for (const source of this.sources) {
      if (!(await source.supports(enriched))) continue;
      this.mergeInto(merged, await source.extract(enriched));
      if (this.isSufficient(merged)) break;
    }

    return merged;
  }

  private isSufficient(data: ExtractedDpeData): boolean {
    return REQUIRED_FIELDS.every((k) => {
      const f = data[k];
      return f.value != null && f.confidence >= SUFFICIENT_CONFIDENCE;
    });
  }

  private mergeInto(
    target: ExtractedDpeData,
    partial: Partial<ExtractedDpeData>,
  ): void {
    const sink = target as Record<ExtractedFieldKey, ExtractedField<unknown>>;
    (Object.keys(partial) as ExtractedFieldKey[]).forEach((key) => {
      const incoming = partial[key];
      if (!incoming || incoming.value == null) return;
      if (incoming.confidence > target[key].confidence) {
        sink[key] = incoming as ExtractedField<unknown>;
      }
    });
  }
}
