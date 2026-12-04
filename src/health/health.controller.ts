import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../infrastructure/database.service';
import { RedisThrottlerStorage } from '../infrastructure/redis-throttler.storage';

@ApiTags('Operations')
@Controller('v1/health')
export class HealthController {
  constructor(
    private readonly config: ConfigService,
    private readonly database: DatabaseService,
    private readonly redis: RedisThrottlerStorage,
  ) {}

  @Get('liveness')
  @ApiOperation({ summary: 'Report process liveness' })
  @ApiOkResponse({ schema: { example: { status: 'ok' } } })
  liveness(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('readiness')
  @ApiOperation({ summary: 'Report service readiness' })
  @ApiOkResponse({
    schema: { example: { status: 'ready', checks: { database: 'ok', redis: 'ok' } } },
  })
  async readiness(): Promise<{
    status: 'ready';
    checks: { database: 'ok'; redis: 'ok' };
    version: string;
  }> {
    await Promise.all([this.database.query('select 1'), this.redis.ping()]);
    return {
      status: 'ready',
      checks: { database: 'ok', redis: 'ok' },
      version: String(this.config.get('npm_package_version') ?? '0.1.0'),
    };
  }
}
