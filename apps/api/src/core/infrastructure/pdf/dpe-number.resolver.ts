import { Injectable } from '@nestjs/common';
import { ExtractionContext } from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { looksLikePdf, readPdfText } from './pdf-text-reader.js';

export interface ResolvedDpeNumber {
  dpeNumber: string | null;
  /** Couche texte lue au passage (réutilisable par T1 via le cache du contexte). */
  rawText?: string;
}

/**
 * Résout le n° DPE nécessaire à l'appel ADEME :
 *  1. saisie utilisateur si fournie ;
 *  2. sinon, scan ciblé de la couche texte du PDF (peu coûteux).
 */
@Injectable()
export class DpeNumberResolver {
  async resolve(ctx: ExtractionContext): Promise<ResolvedDpeNumber> {
    const fromInput = normalize(ctx.dpeNumber);
    if (fromInput) return { dpeNumber: fromInput };

    let rawText = ctx.rawText;
    if (rawText == null && looksLikePdf(ctx.pdf.buffer)) {
      try {
        rawText = await readPdfText(ctx.pdf.buffer);
      } catch {
        rawText = '';
      }
    }

    return { dpeNumber: rawText ? extractFromText(rawText) : null, rawText };
  }
}

/** Uppercase + sans espaces ; renvoie null si pas exactement 13 alphanum. */
function normalize(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const candidate = raw.toUpperCase().replace(/\s/g, '');
  return /^[0-9A-Z]{13}$/.test(candidate) ? candidate : null;
}

function extractFromText(text: string): string | null {
  const anchored = text.match(
    /n[°ºo]\s*(?:de\s*)?dpe\s*:?\s*([0-9A-Z]{13})/i,
  );
  if (anchored) return anchored[1].toUpperCase();

  // Repli : jeton de 13 caractères mêlant chiffres ET lettres.
  const loose = text.match(
    /\b(?=[0-9A-Z]{13}\b)(?=.*[A-Z])(?=.*\d)[0-9A-Z]{13}\b/i,
  );
  return loose ? loose[0].toUpperCase() : null;
}
