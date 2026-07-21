import { Injectable } from '@nestjs/common';
import { AnnonceDto } from '@uplace/shared';
import { PdfDocument } from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { AnnonceBuilderService } from '../_shared/annonce-builder.service.js';
import { GenerateAnnonceInput } from '../_shared/generate-annonce.input.js';

export interface GenerateAnnonceQuery {
  input: GenerateAnnonceInput;
  pdf: PdfDocument;
}

/** Produit le DTO structuré de l'annonce (aucune mutation d'état : lecture pure). */
@Injectable()
export class GenerateAnnonceQueryHandler {
  constructor(private readonly builder: AnnonceBuilderService) {}

  async execute(query: GenerateAnnonceQuery): Promise<AnnonceDto> {
    const annonce = await this.builder.build(query.input, query.pdf);
    return annonce.toDto();
  }
}
