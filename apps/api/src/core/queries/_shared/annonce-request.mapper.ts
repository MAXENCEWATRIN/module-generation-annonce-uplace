import { InvalidPdfError } from '../../domain/dpe-annonce/errors/invalid-pdf.error.js';
import { PdfDocument } from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { AnnonceRequestDto } from './annonce-request.dto.js';
import { GenerateAnnonceInput } from './generate-annonce.input.js';

/** Fichier uploadé (multipart) → PdfDocument du domaine. Lève si absent/vide. */
export function toPdfDocument(
  file: Express.Multer.File | undefined,
): PdfDocument {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new InvalidPdfError('aucun fichier PDF fourni (champ « dpe »).');
  }
  return { buffer: file.buffer, filename: file.originalname };
}

/** DTO HTTP validé → saisie applicative. */
export function toGenerateAnnonceInput(
  dto: AnnonceRequestDto,
): GenerateAnnonceInput {
  return {
    transactionType: dto.transactionType,
    furnishing: dto.furnishing ?? null,
    numeroDpe: dto.numeroDpe ?? null,
    agentName: dto.agentName ?? null,
    agencyName: dto.agencyName ?? null,
    useAssistant: dto.useAssistant ?? false,
    assistantBrief: dto.assistantBrief ?? null,
    rental:
      dto.transactionType === 'RENTAL'
        ? {
            monthlyRentExcludingCharges: dto.monthlyRentExcludingCharges ?? null,
            chargesAmount: dto.chargesAmount ?? null,
            chargesSettlementMode: dto.chargesSettlementMode ?? null,
            agencyFeesTtc: dto.agencyFeesTtc ?? null,
            securityDeposit: dto.securityDeposit ?? null,
            inventoryFeesEntry: dto.inventoryFeesEntry ?? null,
          }
        : null,
  };
}
