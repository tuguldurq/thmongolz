import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { collectDefaultMetrics, Registry } from '@prometheus-io/client';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { MetricsInterceptor } from './common/interceptors/metrics.interceptor';
import { Environment, validateEnvironment } from './config/env';
import { HealthController } from './health/health.controller';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { RedisThrottlerStorage } from './infrastructure/redis-throttler.storage';
import { MetricsController } from './observability/metrics.controller';
import { AuthModule } from './auth/auth.module';
import { StudioModule } from './studios/studio.module';
import { PublishingModule } from './publishing/publishing.module';
import { AdminModule } from './admin/admin.module';
import { IdempotencyModule } from './common/idempotency/idempotency.module';
import { MultiplayerModule } from './multiplayer/multiplayer.module';
import { HostingModule } from './hosting/hosting.module';
import { BetaModule } from './beta/beta.module';
import { GameDataModule } from './gamedata/gamedata.module';

@Module({
  imports: [
    InfrastructureModule,
    AuthModule,
    StudioModule,
    PublishingModule,
    AdminModule,
    IdempotencyModule,
    MultiplayerModule,
    HostingModule,
    BetaModule,
    GameDataModule,
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: (input) => validateEnvironment(input),
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService<Environment, true>],
      useFactory: (config: ConfigService<Environment, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          redact: ['req.headers.authorization', 'req.headers.cookie'],
          customProps: (request) => ({
            environment: config.get('NODE_ENV', { infer: true }),
            requestId: request.headers['x-request-id'],
          }),
        },
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService<Environment, true>, RedisThrottlerStorage],
      useFactory: (config: ConfigService<Environment, true>, storage: RedisThrottlerStorage) => ({
        storage,
        throttlers: [
          {
            ttl: config.get('RATE_LIMIT_TTL_MS', { infer: true }),
            limit: config.get('RATE_LIMIT_REQUESTS', { infer: true }),
          },
        ],
      }),
    }),
  ],
  controllers: [HealthController, MetricsController],
  providers: [
    {
      provide: Registry,
      useFactory: () => {
        const registry = new Registry();
        collectDefaultMetrics({ register: registry });
        return registry;
      },
    },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor },
  ],
})
export class AppModule {}
