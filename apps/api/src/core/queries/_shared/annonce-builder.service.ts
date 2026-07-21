import { Inject, Injectable } from '@nestjs/common';
import { MissingRequiredInputError } from '../../domain/dpe-annonce/errors/missing-required-input.error.js';
import { Annonce } from '../../domain/dpe-annonce/annonce.js';
import { DpeReport } from '../../domain/dpe-annonce/dpe-report.js';
import { RentalTerms } from '../../domain/dpe-annonce/rental-terms.js';
import { Money } from '../../domain/dpe-annonce/money.js';
import {
  DpeDataExtractor,
  DPE_DATA_EXTRACTOR,
} from '../../domain/_ports/dpe-data-extractor.port.js';
import { PdfDocument } from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { GenerateAnnonceInput, RentalInput } from './generate-annonce.input.js';

/**
 * Orchestration métier partagée par les deux query-handlers (generate-annonce, prettify-annonce) :
 *  1. valide les informations obligatoires (sinon erreur métier concrète),
 *  2. extrait les données du DPE (ADEME en priorité, PDF en repli),
 *  3. assemble l'agrégat Annonce.
 */
@Injectable()
export class AnnonceBuilderService {
  constructor(
    @Inject(DPE_DATA_EXTRACTOR)
    private readonly extractor: DpeDataExtractor,
  ) {}

  async build(input: GenerateAnnonceInput, pdf: PdfDocument): Promise<Annonce> {
    this.validateRequiredInputs(input);

    const rental =
      input.transactionType === 'RENTAL' ? this.buildRentalTerms(input) : null;

    const extracted = await this.extractor.extract({
      pdf,
      dpeNumber: input.numeroDpe ?? null,
    });
    const dpe = DpeReport.fromExtracted(extracted);

    return new Annonce(input.transactionType, dpe, rental);
  }

  /** Lève MissingRequiredInputError listant TOUT ce qui manque, en une fois. */
  private validateRequiredInputs(input: GenerateAnnonceInput): void {
    const missing: string[] = [];

    if (input.transactionType !== 'SALE' && input.transactionType !== 'RENTAL') {
      missing.push('type de transaction (vente ou location)');
    }

    if (input.transactionType === 'RENTAL') {
      if (input.furnishing !== 'FURNISHED' && input.furnishing !== 'UNFURNISHED') {
        missing.push('type de location (meublé ou vide)');
      }
      const r = input.rental ?? {};
      if (r.monthlyRentExcludingCharges == null) {
        missing.push('loyer mensuel hors charges');
      }
      if (r.chargesAmount == null) {
        missing.push('montant des charges locatives');
      }
      if (!r.chargesSettlementMode) {
        missing.push('mode de règlement des charges');
      }
      if (r.agencyFeesTtc == null) {
        missing.push('honoraires TTC agence à la charge du locataire');
      }
      // securityDeposit et inventoryFeesEntry sont "si applicable" -> non bloquants.
    }

    if (missing.length > 0) {
      throw new MissingRequiredInputError(missing);
    }
  }

  /**
   * Pré-condition : validateRequiredInputs() a déjà garanti la présence des
   * champs locatifs obligatoires (sinon une erreur métier a été levée).
   */
  private buildRentalTerms(input: GenerateAnnonceInput): RentalTerms {
    const r: RentalInput = input.rental ?? {};

    return new RentalTerms(
      input.furnishing as RentalTerms['furnishing'],
      Money.fromEuros(r.monthlyRentExcludingCharges!, 'loyer mensuel hors charges'),
      {
        amount: Money.fromEuros(r.chargesAmount!, 'montant des charges'),
        settlementMode: r.chargesSettlementMode!,
      },
      Money.fromEuros(r.agencyFeesTtc!, 'honoraires agence'),
      r.securityDeposit != null
        ? Money.fromEuros(r.securityDeposit, 'dépôt de garantie')
        : null,
      r.inventoryFeesEntry != null
        ? Money.fromEuros(r.inventoryFeesEntry, "honoraires état des lieux d'entrée")
        : null,
    );
  }
}
