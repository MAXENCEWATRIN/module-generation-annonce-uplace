import { Inject, Injectable } from '@nestjs/common';
import { EnergyRating, PropertyType } from '@uplace/shared';
import {
  ADEME_DPE_GATEWAY,
  AdemeDpeGateway,
  AdemeDpeRecord,
} from '../../domain/_ports/ademe-dpe.gateway.port.js';
import {
  DpeSourceExtractor,
  ExtractedDpeData,
  ExtractedField,
  ExtractionContext,
} from '../../domain/_ports/pdf-dpe-extractor.port.js';

const SOURCE = 'ademe';
const RATINGS: ReadonlyArray<string> = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/**
 * T3 — Source primaire ADEME (layout-independent : règle le problème des tableaux à la racine).
 * Nécessite un n° DPE (résolu en amont). Renvoie {} si indisponible → repli PDF via l'orchestrateur.
 * Adapter : implémente DpeSourceExtractor en délégant au port AdemeDpeGateway.
 */
@Injectable()
export class AdemeSourceAdapter implements DpeSourceExtractor {
  readonly technique = SOURCE;

  constructor(
    @Inject(ADEME_DPE_GATEWAY)
    private readonly gateway: AdemeDpeGateway,
  ) {}

  async supports(ctx: ExtractionContext): Promise<boolean> {
    return ctx.dpeNumber != null && ctx.dpeNumber.length > 0;
  }

  async extract(ctx: ExtractionContext): Promise<Partial<ExtractedDpeData>> {
    if (!ctx.dpeNumber) return {};
    const record = await this.gateway.findByDpeNumber(ctx.dpeNumber);
    return record ? mapAdemeRecordToExtracted(record) : {};
  }
}

/** Mappe un AdemeDpeRecord vers des champs ExtractedDpeData (confiance haute, source "ademe"). */
export function mapAdemeRecordToExtracted(
  r: AdemeDpeRecord,
): Partial<ExtractedDpeData> {
  const cost = field(r.totalAnnualEnergyCostEur, 0.5); // point estimé : laisse la fourchette PDF primer
  return {
    dpeNumber: field(r.numeroDpe),
    issueDate: field(r.issueDate),
    energyClass: field(rating(r.energyClass)),
    gesClass: field(rating(r.gesClass)),
    energyConsumptionKwhM2Year: field(r.energyConsumptionKwhM2Year),
    gesEmissionsKgCo2M2Year: field(r.gesEmissionsKgCo2M2Year),
    annualEnergyCostMinEur: cost,
    annualEnergyCostMaxEur: cost,
    propertyType: field(propertyType(r.buildingType)),
    livableSurfaceM2: field(r.livableSurfaceM2),
    municipality: field(r.municipality),
    mainEnergy: field(r.mainEnergy),
    mainHeatingDescription: field(r.mainHeatingDescription),
    secondaryEnergy: field(r.secondaryEnergy),
    secondaryHeatingDescription: field(r.secondaryHeatingDescription),
  };
}

function field<T>(value: T | null, confidence = 0.99): ExtractedField<T> {
  return value == null
    ? { value: null, confidence: 0, source: SOURCE }
    : { value, confidence, source: SOURCE };
}

function rating(v: string | null): EnergyRating | null {
  if (!v) return null;
  const up = v.trim().toUpperCase();
  return RATINGS.includes(up) ? (up as EnergyRating) : null;
}

function propertyType(v: string | null): PropertyType | null {
  if (!v) return null;
  const t = v.toLowerCase();
  if (t.includes('maison')) return 'HOUSE';
  if (t.includes('appartement')) return 'APARTMENT';
  return null;
}
