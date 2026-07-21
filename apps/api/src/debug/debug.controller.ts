import {
  Body,
  Controller,
  Inject,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InvalidPdfError } from '../core/domain/dpe-annonce/errors/invalid-pdf.error.js';
import { DpeDataExtractor, DPE_DATA_EXTRACTOR } from '../core/domain/_ports/dpe-data-extractor.port.js';
import { ExtractedDpeData } from '../core/domain/_ports/pdf-dpe-extractor.port.js';
import { readPdfText } from '../core/infrastructure/pdf/pdf-text-reader.js';
import { AdemeRawDebugClient, AdemeRawResult } from './ademe-raw-debug.client.js';

/**
 * ⚠️ CONTROLLER TEMPORAIRE — OUTIL DE DEBUG. À SUPPRIMER AVANT PRODUCTION.
 *
 * Renvoie le texte brut du PDF (pdf-parse, non transformé) + le résultat de l'orchestrateur
 * RÉEL (ADEME + repli PDF) champ par champ avec sa source (`ademe`, `text-layer`, `resolver`…),
 * pour diagnostiquer quelle technique a fourni chaque valeur.
 *
 * Pour le retirer : supprimer ce dossier `debug/` + l'import DebugModule dans AppModule.
 */
@Controller('api/debug')
export class DebugController {
  constructor(
    @Inject(DPE_DATA_EXTRACTOR)
    private readonly extractor: DpeDataExtractor,
    private readonly ademeRaw: AdemeRawDebugClient,
  ) {}

  /** ⚠️ TEMP — Réponse BRUTE de l'ADEME pour un n° DPE (inspection de tous les champs). */
  @Post('ademe')
  async ademe(@Body('numeroDpe') numeroDpe?: string): Promise<AdemeRawResult> {
    return this.ademeRaw.fetchRaw(numeroDpe ?? '');
  }

  @Post('extraction')
  @UseInterceptors(FileInterceptor('dpe'))
  async extraction(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('numeroDpe') numeroDpe?: string,
  ): Promise<DebugExtractionResult> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new InvalidPdfError('aucun fichier PDF fourni (champ « dpe »).');
    }

    let rawText: string;
    try {
      rawText = await readPdfText(file.buffer);
    } catch (err) {
      throw new InvalidPdfError(
        err instanceof Error ? err.message : 'lecture du PDF impossible',
      );
    }

    const extracted = await this.extractor.extract({
      pdf: { buffer: file.buffer, filename: file.originalname },
      dpeNumber: numeroDpe?.trim() || null,
      rawText,
    });

    return {
      filename: file.originalname,
      byteSize: file.size,
      charCount: rawText.length,
      hasTextLayer: rawText.trim().length > 0,
      rawText,
      extracted: toRows(extracted),
    };
  }
}

interface ExtractedRow {
  field: string;
  value: string | null;
  confidence: number;
  source: string | null;
  raw: string | null;
}

interface DebugExtractionResult {
  filename: string | undefined;
  byteSize: number;
  charCount: number;
  hasTextLayer: boolean;
  rawText: string;
  extracted: ExtractedRow[];
}

function toRows(data: ExtractedDpeData): ExtractedRow[] {
  return (Object.keys(data) as (keyof ExtractedDpeData)[]).map((field) => {
    const f = data[field];
    return {
      field,
      value: f?.value != null ? String(f.value) : null,
      confidence: f?.confidence ?? 0,
      source: f?.source ?? null,
      raw: f?.raw ?? null,
    };
  });
}
