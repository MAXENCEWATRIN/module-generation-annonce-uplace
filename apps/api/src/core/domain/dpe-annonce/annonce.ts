import { AnnonceDto, TransactionType } from '@uplace/shared';
import { DpeReport } from './dpe-report.js';
import { RentalTerms } from './rental-terms.js';

/**
 * Agrégat racine : une annonce immobilière assemblée à partir du type de
 * transaction, des données DPE extraites et, en location, des conditions locatives.
 */
export class Annonce {
  constructor(
    public readonly transactionType: TransactionType,
    public readonly dpe: DpeReport,
    public readonly rental: RentalTerms | null,
  ) {}

  get isRental(): boolean {
    return this.transactionType === 'RENTAL';
  }

  toDto(): AnnonceDto {
    return {
      transactionType: this.transactionType,
      property: this.dpe.toPropertyDto(),
      energyPerformance: this.dpe.toEnergyPerformanceDto(),
      rental: this.rental?.toDto() ?? null,
    };
  }
}
