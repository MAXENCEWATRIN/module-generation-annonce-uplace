import { describe, expect, it, vi } from 'vitest';
import {
  DpeSourceExtractor,
  ExtractedDpeData,
  ExtractedField,
  ExtractionContext,
} from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { DpeExtractionChainAdapter } from './dpe-extraction-chain.adapter.js';
import { DpeNumberResolver } from './dpe-number.resolver.js';

const ctx: ExtractionContext = {
  pdf: { buffer: Buffer.from('%PDF-') },
  dpeNumber: '2287E0334980E',
};

const f = <T>(value: T, confidence = 0.99): ExtractedField<T> => ({
  value,
  confidence,
  source: 'test',
});

/** Partial couvrant tous les champs requis (pour déclencher le court-circuit). */
function sufficientPartial(source: string): Partial<ExtractedDpeData> {
  const g = <T>(v: T): ExtractedField<T> => ({ value: v, confidence: 0.99, source });
  return {
    energyClass: g('D'),
    energyConsumptionKwhM2Year: g(191),
    gesClass: g('B'),
    gesEmissionsKgCo2M2Year: g(9),
    propertyType: g('APARTMENT'),
    livableSurfaceM2: g(114),
    municipality: g('Paris'),
  };
}

const resolver = {
  resolve: async (c: ExtractionContext) => ({
    dpeNumber: c.dpeNumber,
    rawText: 'texte',
  }),
} as unknown as DpeNumberResolver;

function source(
  technique: string,
  partial: Partial<ExtractedDpeData>,
): DpeSourceExtractor & { extract: ReturnType<typeof vi.fn> } {
  return {
    technique,
    supports: async () => true,
    extract: vi.fn(async () => partial),
  };
}

describe('DpeExtractionChainAdapter (orchestrateur priorisé)', () => {
  it('court-circuite le PDF quand ADEME suffit', async () => {
    const ademe = source('ademe', sufficientPartial('ademe'));
    const t1 = source('text-layer', { municipality: f('Autre') });
    const chain = new DpeExtractionChainAdapter([ademe, t1], resolver);

    const result = await chain.extract(ctx);

    expect(ademe.extract).toHaveBeenCalledTimes(1);
    expect(t1.extract).not.toHaveBeenCalled(); // court-circuit
    expect(result.municipality.value).toBe('Paris');
    expect(result.energyClass.source).toBe('ademe');
  });

  it('retombe sur le PDF quand ADEME ne renvoie rien', async () => {
    const ademe = source('ademe', {});
    const t1 = source('text-layer', sufficientPartial('text-layer'));
    const chain = new DpeExtractionChainAdapter([ademe, t1], resolver);

    const result = await chain.extract(ctx);

    expect(ademe.extract).toHaveBeenCalledTimes(1);
    expect(t1.extract).toHaveBeenCalledTimes(1); // repli
    expect(result.energyClass.value).toBe('D');
    expect(result.energyClass.source).toBe('text-layer');
  });

  it('renseigne le n° DPE résolu même sans source', async () => {
    const chain = new DpeExtractionChainAdapter([], resolver);
    const result = await chain.extract(ctx);
    expect(result.dpeNumber.value).toBe('2287E0334980E');
    expect(result.dpeNumber.source).toBe('resolver');
  });
});
