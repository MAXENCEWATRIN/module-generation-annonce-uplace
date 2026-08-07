import { Inject, Injectable } from '@nestjs/common';
import {
  AnnonceAssistant,
  AnnonceHookFacts,
  ANNONCE_ASSISTANT,
} from '../../domain/_ports/annonce-assistant.port.js';
import { Annonce } from '../../domain/dpe-annonce/annonce.js';
import { PdfDocument } from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { AnnonceBuilderService } from '../_shared/annonce-builder.service.js';
import { AnnonceTextWriter } from '../_shared/annonce-text.writer.js';
import { GenerateAnnonceInput } from '../_shared/generate-annonce.input.js';

export interface PrettifyAnnonceQuery {
  input: GenerateAnnonceInput;
  pdf: PdfDocument;
}

/** Produit le texte d'annonce prêt à copier-coller (aucune mutation d'état : lecture pure). */
@Injectable()
export class PrettifyAnnonceQueryHandler {
  constructor(
    private readonly builder: AnnonceBuilderService,
    private readonly writer: AnnonceTextWriter,
    @Inject(ANNONCE_ASSISTANT)
    private readonly assistant: AnnonceAssistant,
  ) {}

  async execute(query: PrettifyAnnonceQuery): Promise<string> {
    const annonce = await this.builder.build(query.input, query.pdf);

    // Accroche IA uniquement si demandée ; sinon (ou en cas d'échec) accroche déterministe.
    const hookOverride = query.input.useAssistant
      ? await this.generateHookSafely(annonce, query.input.assistantBrief ?? '')
      : null;

    return this.writer.write(annonce, {
      agentName: query.input.agentName,
      agencyName: query.input.agencyName,
      hookOverride,
    });
  }

  /**
   * Le port est censé être résilient (jamais lever) ; on l'enveloppe malgré tout pour
   * garantir le repli déterministe quel que soit l'adapter branché.
   */
  private async generateHookSafely(
    annonce: Annonce,
    brief: string,
  ): Promise<string | null> {
    try {
      return await this.assistant.generateHook({
        brief,
        facts: toHookFacts(annonce),
      });
    } catch {
      return null;
    }
  }
}

/** Faits ancrants extraits de l'agrégat (minimisation : rien de perso, pas d'adresse exacte). */
function toHookFacts(annonce: Annonce): AnnonceHookFacts {
  const dpe = annonce.dpe;
  return {
    transactionType: annonce.transactionType,
    propertyType: dpe.propertyType,
    livableSurfaceM2: dpe.livableSurfaceM2,
    municipality: dpe.municipality,
    energyClass: dpe.energyClass?.letter ?? null,
    gesClass: dpe.gesClass?.letter ?? null,
    furnished: annonce.rental ? annonce.rental.furnishing === 'FURNISHED' : null,
  };
}
