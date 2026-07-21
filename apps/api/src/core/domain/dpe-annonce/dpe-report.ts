import {
  EnergyPerformanceDto,
  PropertyDto,
  PropertyType,
} from '@uplace/shared';
import {
  ExtractedDpeData,
  ExtractedField,
} from '../_ports/pdf-dpe-extractor.port.js';
import { DpeNumber } from './dpe-number.js';
import { EnergyClass } from './energy-class.js';

const val = <T>(field: ExtractedField<T> | undefined): T | null =>
  field?.value ?? null;

/**
 * Rapport DPE normalisé (value object du domaine).
 * Construit à partir des champs extraits ; centralise la validation des lettres
 * et le calcul de la passoire thermique.
 */
export class DpeReport {
  private constructor(
    readonly dpeNumber: DpeNumber | null,
    readonly issueDate: string | null,
    readonly energyClass: EnergyClass | null,
    readonly energyConsumptionKwhM2Year: number | null,
    readonly gesClass: EnergyClass | null,
    readonly gesEmissionsKgCo2M2Year: number | null,
    readonly annualEnergyCostMinEur: number | null,
    readonly annualEnergyCostMaxEur: number | null,
    readonly energyPriceReferenceYear: number | null,
    readonly propertyType: PropertyType | null,
    readonly livableSurfaceM2: number | null,
    readonly municipality: string | null,
    readonly mainEnergy: string | null,
    readonly mainHeatingDescription: string | null,
    readonly secondaryEnergy: string | null,
    readonly secondaryHeatingDescription: string | null,
  ) {}

  static fromExtracted(data: ExtractedDpeData): DpeReport {
    return new DpeReport(
      DpeNumber.parse(val(data.dpeNumber)),
      val(data.issueDate),
      EnergyClass.parse(val(data.energyClass)),
      val(data.energyConsumptionKwhM2Year),
      EnergyClass.parse(val(data.gesClass)),
      val(data.gesEmissionsKgCo2M2Year),
      val(data.annualEnergyCostMinEur),
      val(data.annualEnergyCostMaxEur),
      val(data.energyPriceReferenceYear),
      val(data.propertyType),
      val(data.livableSurfaceM2),
      val(data.municipality),
      val(data.mainEnergy),
      val(data.mainHeatingDescription),
      val(data.secondaryEnergy),
      val(data.secondaryHeatingDescription),
    );
  }

  /** Passoire thermique (F ou G). null si la classe énergie est inconnue. */
  get isEnergySieve(): boolean | null {
    return this.energyClass?.isEnergySieve ?? null;
  }

  toEnergyPerformanceDto(): EnergyPerformanceDto {
    return {
      dpeNumber: this.dpeNumber?.value ?? null,
      issueDate: this.issueDate,
      energyClass: this.energyClass?.letter ?? null,
      energyConsumptionKwhM2Year: this.energyConsumptionKwhM2Year,
      gesClass: this.gesClass?.letter ?? null,
      gesEmissionsKgCo2M2Year: this.gesEmissionsKgCo2M2Year,
      annualEnergyCostMinEur: this.annualEnergyCostMinEur,
      annualEnergyCostMaxEur: this.annualEnergyCostMaxEur,
      energyPriceReferenceYear: this.energyPriceReferenceYear,
      isEnergySieve: this.isEnergySieve,
    };
  }

  toPropertyDto(): PropertyDto {
    return {
      propertyType: this.propertyType,
      livableSurfaceM2: this.livableSurfaceM2,
      municipality: this.municipality,
      mainEnergy: this.mainEnergy,
      mainHeatingDescription: this.mainHeatingDescription,
      secondaryEnergy: this.secondaryEnergy,
      secondaryHeatingDescription: this.secondaryHeatingDescription,
    };
  }
}
