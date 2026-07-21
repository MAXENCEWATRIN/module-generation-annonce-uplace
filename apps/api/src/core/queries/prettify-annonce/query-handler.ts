import { Injectable } from '@nestjs/common';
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
  ) {}

  async execute(query: PrettifyAnnonceQuery): Promise<string> {
    const annonce = await this.builder.build(query.input, query.pdf);
    return this.writer.write(annonce, {
      agentName: query.input.agentName,
      agencyName: query.input.agencyName,
    });
  }
}
