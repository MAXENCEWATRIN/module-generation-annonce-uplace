import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ademeConfig } from './config/ademe.config.js';
import { assistantConfig } from './config/assistant.config.js';
import { validateEnv } from './config/env.validation.js';
import { CoreModule } from './core/core.module.js';
import { DebugModule } from './debug/debug.module.js'; // ⚠️ TEMPORAIRE (debug) — retirer en prod

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [ademeConfig, assistantConfig],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get('THROTTLE_TTL_MS') ?? 60000),
          limit: Number(config.get('THROTTLE_LIMIT') ?? 30),
        },
      ],
    }),
    CoreModule,
    DebugModule, // ⚠️ TEMPORAIRE (debug) — retirer en prod
  ],
  providers: [
    // Rate limiting global de NOS endpoints (protège l'ADEME du flood, respecte ses quotas).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
