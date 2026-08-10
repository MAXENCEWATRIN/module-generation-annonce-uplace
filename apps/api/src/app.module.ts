import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ademeConfig } from './config/ademe.config.js';
import { assistantConfig } from './config/assistant.config.js';
import { isDebugEnabled, webDistPath } from './config/deployment.config.js';
import { validateEnv } from './config/env.validation.js';
import { CoreModule } from './core/core.module.js';
import { DebugModule } from './debug/debug.module.js'; // ⚠️ TEMPORAIRE (debug) — retirer en prod

const webDist = webDistPath();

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

    // Déploiement mono-service : l'API sert aussi le front compilé, donc une seule URL
    // et aucun CORS à gérer. En dev, WEB_DIST_PATH est absent et Vite s'en charge.
    ...(webDist
      ? [
          ServeStaticModule.forRoot({
            rootPath: resolve(process.cwd(), webDist),
            exclude: ['/api/(.*)'],
          }),
        ]
      : []),

    // ⚠️ TEMPORAIRE (debug) — fermé par défaut en production (cf. DEBUG_ENDPOINTS_ENABLED).
    ...(isDebugEnabled() ? [DebugModule] : []),
  ],
  providers: [
    // Rate limiting global de NOS endpoints (protège l'ADEME du flood, respecte ses quotas).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
