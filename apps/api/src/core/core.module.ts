import { Module } from '@nestjs/common';
import { ADEME_DPE_GATEWAY } from './domain/_ports/ademe-dpe.gateway.port.js';
import { ANNONCE_ASSISTANT } from './domain/_ports/annonce-assistant.port.js';
import {
  DPE_DATA_EXTRACTOR,
} from './domain/_ports/dpe-data-extractor.port.js';
import { DPE_SOURCE_EXTRACTORS } from './domain/_ports/pdf-dpe-extractor.port.js';
import { AdemeDpeAdapter } from './infrastructure/ademe/ademe-dpe.adapter.js';
import { AnthropicAssistantAdapter } from './infrastructure/assistant/anthropic-assistant.adapter.js';
import { AdemeSourceAdapter } from './infrastructure/ademe/ademe-source.adapter.js';
import { DpeExtractionChainAdapter } from './infrastructure/pdf/dpe-extraction-chain.adapter.js';
import { DpeNumberResolver } from './infrastructure/pdf/dpe-number.resolver.js';
import { TextLayerDpeExtractor } from './infrastructure/pdf/adapters/text-layer.adapter.js';
import { GenerateAnnonceHttpController } from './queries/generate-annonce/http.controller.js';
import { GenerateAnnonceQueryHandler } from './queries/generate-annonce/query-handler.js';
import { PrettifyAnnonceHttpController } from './queries/prettify-annonce/http.controller.js';
import { PrettifyAnnonceQueryHandler } from './queries/prettify-annonce/query-handler.js';
import { AnnonceBuilderService } from './queries/_shared/annonce-builder.service.js';
import { AnnonceTextWriter } from './queries/_shared/annonce-text.writer.js';

/**
 * Module central : wiring de toutes les queries, adapters et tokens DI du module.
 * Mirroir de la convention `core.module.ts` — un seul module NestJS, pas de
 * sous-modules par feature.
 */
@Module({
  controllers: [
    // === Queries ===
    GenerateAnnonceHttpController,
    PrettifyAnnonceHttpController,
  ],
  providers: [
    // === Query handlers ===
    GenerateAnnonceQueryHandler,
    PrettifyAnnonceQueryHandler,

    // === Services partagés ===
    AnnonceBuilderService,
    AnnonceTextWriter,

    // === Accès ADEME (adapter derrière le port) ===
    { provide: ADEME_DPE_GATEWAY, useClass: AdemeDpeAdapter },

    // === Assistant de rédaction (adapter interchangeable derrière un port neutre) ===
    { provide: ANNONCE_ASSISTANT, useClass: AnthropicAssistantAdapter },

    // === Sources d'extraction (ordre = priorité : ADEME d'abord, PDF en repli) ===
    AdemeSourceAdapter,
    TextLayerDpeExtractor,
    DpeNumberResolver,
    {
      provide: DPE_SOURCE_EXTRACTORS,
      useFactory: (ademe: AdemeSourceAdapter, textLayer: TextLayerDpeExtractor) => [
        ademe,
        textLayer,
      ],
      inject: [AdemeSourceAdapter, TextLayerDpeExtractor],
    },

    // === Extracteur agrégé (orchestrateur) consommé par l'application + le debug ===
    { provide: DPE_DATA_EXTRACTOR, useClass: DpeExtractionChainAdapter },
  ],
  exports: [DPE_DATA_EXTRACTOR],
})
export class CoreModule {}
