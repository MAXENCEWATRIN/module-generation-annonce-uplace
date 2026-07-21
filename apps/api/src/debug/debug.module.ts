import { Module } from '@nestjs/common';
import { CoreModule } from '../core/core.module.js';
import { AdemeRawDebugClient } from './ademe-raw-debug.client.js';
import { DebugController } from './debug.controller.js';

/**
 * ⚠️ MODULE TEMPORAIRE — OUTIL DE DEBUG. À SUPPRIMER AVANT PRODUCTION.
 * Importe CoreModule pour réutiliser l'orchestrateur d'extraction (DPE_DATA_EXTRACTOR).
 */
@Module({
  imports: [CoreModule],
  controllers: [DebugController],
  providers: [AdemeRawDebugClient],
})
export class DebugModule {}
