import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerStorage } from '@nestjs/throttler';
import { createClient, RedisClientType } from 'redis';
import { Environment } from '../config/env';

const INCREMENT_SCRIPT = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
local timeToExpire = redis.call("PTTL", KEYS[1])
local isBlocked = 0
if current > tonumber(ARGV[2]) then
  isBlocked = 1
  if tonumber(ARGV[3]) > 0 then
    redis.call("PEXPIRE", KEYS[1], ARGV[3])
    timeToExpire = redis.call("PTTL", KEYS[1])
  end
end
return { current, timeToExpire, isBlocked }
`;

@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage, OnModuleDestroy {
  private readonly client: RedisClientType;

  constructor(config: ConfigService<Environment, true>) {
    this.client = createClient({
      url: config.get('REDIS_URL', { infer: true }),
      socket: {
        connectTimeout: 5_000,
        reconnectStrategy: (retries) => Math.min(retries * 100, 3_000),
      },
    });
    this.client.on('error', () => {
      // Connection health is reported by readiness; request handling retries on the next attempt.
    });
  }

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<{
    totalHits: number;
    timeToExpire: number;
    isBlocked: boolean;
    timeToBlockExpire: number;
  }> {
    await this.ensureConnected();
    const result = await this.client.eval(INCREMENT_SCRIPT, {
      keys: [`throttle:${throttlerName}:${key}`],
      arguments: [String(ttl), String(limit), String(blockDuration)],
    });
    if (
      !Array.isArray(result) ||
      result.length !== 3 ||
      result.some((value) => typeof value !== 'number')
    ) {
      throw new Error('Redis returned an invalid throttle result');
    }

    return {
      totalHits: Number(result[0]),
      timeToExpire: Number(result[1]),
      isBlocked: Number(result[2]) === 1,
      timeToBlockExpire: Number(result[2]) === 1 ? Number(result[1]) : 0,
    };
  }

  async ping(): Promise<'PONG'> {
    await this.ensureConnected();
    const result = await this.client.ping();
    if (result !== 'PONG') {
      throw new Error(`Redis health check failed with ${result}`);
    }
    return result;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.isOpen) await this.client.quit();
  }

  private async ensureConnected(): Promise<void> {
    if (!this.client.isOpen) await this.client.connect();
  }
}
