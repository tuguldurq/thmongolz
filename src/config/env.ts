import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  PUBLIC_BASE_URL: z.url().default('http://localhost:3000'),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  OTEL_ENABLED: z.enum(['true', 'false']).default('false'),
  OTEL_SERVICE_NAME: z.string().min(1).default('themongolz-api'),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.url().default('http://localhost:4318'),
  RATE_LIMIT_TTL_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_REQUESTS: z.coerce.number().int().positive().default(120),
  SESSION_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(300).max(3600).default(900),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce.number().int().min(3600).max(2_592_000).default(2_592_000),
  JWT_SECRET: z.string().min(32).default('local-development-secret-change-me!'),
  PACKAGE_STORAGE_PATH: z.string().min(1).default('/tmp/themongolz-packages'),
  PACKAGE_MAX_SIZE_BYTES: z.coerce.number().int().min(1).max(1_073_741_824).default(104_857_600),
  PACKAGE_SCANNER_ENDPOINT: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.url().optional(),
  ),
  PACKAGE_SCANNER_TOKEN: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(16).optional(),
  ),
  SERVER_ORCHESTRATOR_ENDPOINT: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.url().optional(),
  ),
  SERVER_ORCHESTRATOR_TOKEN: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(16).optional(),
  ),
  LAUNCH_MODE: z.enum(['development', 'technical-beta', 'production']).default('development'),
  BETA_WAITLIST_ENABLED: z.enum(['true', 'false']).default('false'),
  TECHNICAL_BETA_REGIONS: z
    .string()
    .default('sea-sin-1')
    .transform((value) =>
      value
        .split(',')
        .map((region) => region.trim())
        .filter(Boolean),
    ),
  BETA_MINIMUM_BUILD_TAG: z.string().min(1).default('unreleased'),
});

export type Environment = z.infer<typeof schema>;

export function validateEnvironment(input: Record<string, unknown>): Environment {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(`Invalid environment configuration: ${z.prettifyError(result.error)}`);
  }
  if (
    result.data.NODE_ENV === 'production' &&
    result.data.JWT_SECRET === 'local-development-secret-change-me!'
  ) {
    throw new Error('Invalid environment configuration: JWT_SECRET must be set in production');
  }
  if (
    result.data.LAUNCH_MODE !== 'development' &&
    result.data.NODE_ENV === 'production' &&
    result.data.BETA_MINIMUM_BUILD_TAG === 'unreleased'
  ) {
    throw new Error(
      'Invalid environment configuration: BETA_MINIMUM_BUILD_TAG is required for production launch mode',
    );
  }
  if (
    result.data.NODE_ENV === 'production' &&
    (!result.data.PACKAGE_SCANNER_ENDPOINT || !result.data.PACKAGE_SCANNER_TOKEN)
  ) {
    throw new Error(
      'Invalid environment configuration: package scanner endpoint and token are required in production',
    );
  }
  if (
    result.data.NODE_ENV === 'production' &&
    (!result.data.SERVER_ORCHESTRATOR_ENDPOINT || !result.data.SERVER_ORCHESTRATOR_TOKEN)
  ) {
    throw new Error(
      'Invalid environment configuration: server orchestrator endpoint and token are required in production',
    );
  }
  return result.data;
}
