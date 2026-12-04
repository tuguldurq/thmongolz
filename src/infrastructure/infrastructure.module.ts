import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { RedisThrottlerStorage } from './redis-throttler.storage';

@Global()
@Module({
  providers: [DatabaseService, RedisThrottlerStorage],
  exports: [DatabaseService, RedisThrottlerStorage],
})
export class InfrastructureModule {}
