import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { basicAuthCredentials, isSwaggerEnabled } from './config/deployment.config.js';
import { ProblemDetailsExceptionFilter } from './shared-kernel/infrastructure/filters/problem-details-exception.filter.js';
import { basicAuthMiddleware } from './shared-kernel/infrastructure/middleware/basic-auth.middleware.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // Sonde de disponibilité — AVANT l'authentification, pour que l'hébergeur puisse
  // vérifier la santé du service sans identifiants.
  app.use('/healthz', (_req: unknown, res: { json: (body: unknown) => void }) => {
    res.json({ status: 'ok' });
  });

  // Protection de bout en bout du déploiement (front servi, API et Swagger compris).
  const credentials = basicAuthCredentials();
  if (credentials) {
    app.use(basicAuthMiddleware(credentials));
    logger.log('Authentification HTTP Basic active sur l’ensemble du service.');
  } else if (process.env.NODE_ENV === 'production') {
    logger.warn(
      'Service exposé SANS authentification (BASIC_AUTH_USER/BASIC_AUTH_PASSWORD non ' +
        'définis) — quiconque connaît l’URL peut consommer les quotas et le crédit assistant.',
    );
  }

  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new ProblemDetailsExceptionFilter());

  const swaggerEnabled = isSwaggerEnabled();
  if (swaggerEnabled) {
    const swaggerDocument = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Module génération annonce (Uplace)')
        .setDescription(
          "Génère les données/texte d'une annonce immobilière à partir d'un rapport DPE.",
        )
        .setVersion('1.0')
        .build(),
    );
    SwaggerModule.setup('api/docs', app, swaggerDocument);
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API annonce démarrée sur http://localhost:${port}`);
  if (swaggerEnabled) {
    // eslint-disable-next-line no-console
    console.log(`Documentation Swagger : http://localhost:${port}/api/docs`);
  }
}

void bootstrap();
