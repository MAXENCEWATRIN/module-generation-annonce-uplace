import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { ProblemDetailsExceptionFilter } from './shared-kernel/infrastructure/filters/problem-details-exception.filter.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new ProblemDetailsExceptionFilter());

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

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API annonce démarrée sur http://localhost:${port}`);
  // eslint-disable-next-line no-console
  console.log(`Documentation Swagger : http://localhost:${port}/api/docs`);
}

void bootstrap();
