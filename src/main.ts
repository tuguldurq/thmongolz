import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { Environment } from './config/env';
import { startTelemetry } from './instrumentation';
import { WsAdapter } from '@nestjs/platform-ws';

async function bootstrap(): Promise<void> {
  const telemetry = startTelemetry();
  const app = await NestFactory.create(AppModule);
  app.useWebSocketAdapter(new WsAdapter(app, { maxPayload: 16_384 }));
  const logger = app.get(Logger);
  app.useLogger(logger);
  app.use(helmet());
  app.enableShutdownHooks();
  app.enableCors({ origin: false });
  app.enableVersioning({ type: VersioningType.URI });
  app.use((request: Request, response: Response, next: NextFunction) => {
    const requestId = request.headers['x-request-id'];
    request.headers['x-request-id'] = Array.isArray(requestId)
      ? (requestId[0] ?? randomUUID())
      : (requestId ?? randomUUID());
    response.setHeader('x-request-id', request.headers['x-request-id']);
    next();
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.setGlobalPrefix('api', { exclude: ['metrics'] });

  const openApi = new DocumentBuilder()
    .setTitle('The Mongolz Platform API')
    .setDescription('Versioned APIs for identity, publishing, multiplayer, and operations.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .addServer('/api')
    .build();
  const document = SwaggerModule.createDocument(app, openApi);
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/openapi.json',
    yamlDocumentUrl: 'api/openapi.yaml',
  });

  const config = app.get(ConfigService<Environment, true>);
  const port = config.get('PORT', { infer: true });
  const host = config.get('HOST', { infer: true });
  await app.listen(port, host);
  logger.log(`The Mongolz API listening on http://${host}:${String(port)}`);

  const shutdown = (): void => {
    void telemetry?.shutdown();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

void bootstrap();
