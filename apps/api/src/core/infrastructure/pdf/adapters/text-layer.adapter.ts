import { Injectable } from '@nestjs/common';
import { InvalidPdfError } from '../../../domain/dpe-annonce/errors/invalid-pdf.error.js';
import {
  DpeSourceExtractor,
  ExtractedDpeData,
  ExtractionContext,
} from '../../../domain/_ports/pdf-dpe-extractor.port.js';
import { parseDpeText } from '../parsing/dpe-text.parser.js';
import { looksLikePdf, readPdfText } from '../pdf-text-reader.js';

/**
 * T1 — Extraction par couche texte + ancres/regex (repli).
 * 100 % local. Réutilise la couche texte déjà lue par le résolveur (ctx.rawText) si dispo.
 */
@Injectable()
export class TextLayerDpeExtractor implements DpeSourceExtractor {
  readonly technique = 'text-layer';

  async supports(ctx: ExtractionContext): Promise<boolean> {
    return looksLikePdf(ctx.pdf.buffer);
  }

  async extract(ctx: ExtractionContext): Promise<Partial<ExtractedDpeData>> {
    let text = ctx.rawText;
    if (text == null) {
      try {
        text = await readPdfText(ctx.pdf.buffer);
      } catch (err) {
        throw new InvalidPdfError(
          err instanceof Error ? err.message : 'lecture du PDF impossible',
        );
      }
    }

    // Pas de couche texte (PDF scanné) : T1 ne peut rien faire (relève de l'OCR T6).
    if (text.trim().length === 0) return {};

    return parseDpeText(text);
  }
}
