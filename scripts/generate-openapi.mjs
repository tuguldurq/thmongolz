import { mkdir, writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { VersioningType } from '@nestjs/common';
import yaml from 'yaml';

process.env.DATABASE_URL ??= 'postgresql://unused:unused@127.0.0.1:5432/unused?schema=public';
process.env.REDIS_URL ??= 'redis://127.0.0.1:6379';

const { AppModule } = await import('../dist/app.module.js');
const app = await NestFactory.create(AppModule, { logger: false });
app.setGlobalPrefix('api', { exclude: ['metrics'] });
app.enableVersioning({ type: VersioningType.URI });
const config = new DocumentBuilder()
  .setTitle('The Mongolz Platform API')
  .setDescription('Versioned APIs for identity, publishing, multiplayer, and operations.')
  .setVersion('1.0.0')
  .addBearerAuth()
  .addServer('/api')
  .build();
const document = SwaggerModule.createDocument(app, config);
await mkdir('docs', { recursive: true });
await writeFile('docs/openapi.yaml', yaml.stringify(document), 'utf8');
await app.close();
