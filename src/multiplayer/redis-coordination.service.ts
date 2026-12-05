import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { createClient, RedisClientType } from 'redis';
import { Environment } from '../config/env';

@Injectable()
export class RedisCoordinationService implements OnModuleDestroy {
  private readonly client: RedisClientType;
  private readonly subscriber: RedisClientType;

  constructor(config: ConfigService<Environment, true>) {
    this.client = createClient({ url: config.get('REDIS_URL', { infer: true }) });
    this.subscriber = this.client.duplicate();
    this.client.on('error', () => undefined);
    this.subscriber.on('error', () => undefined);
  }

  async withLock<T>(key: string, ttlSeconds: number, operation: () => Promise<T>): Promise<T> {
    await this.connect();
    const token = randomUUID();
    const acquired = await this.client.set(`lock:${key}`, token, {
      condition: 'NX',
      expiration: { type: 'EX', value: ttlSeconds },
    });
    if (!acquired) {
      throw new Error('Matchmaking allocation is already in progress');
    }
    try {
      return await operation();
    } finally {
      await this.client.eval(
        `if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) end return 0`,
        { keys: [`lock:${key}`], arguments: [token] },
      );
    }
  }

  async queueTicket(ticketId: string, score: number, queueKey: string): Promise<void> {
    await this.connect();
    await this.client.zAdd(`matchmaking:${queueKey}`, { value: ticketId, score });
  }

  async removeTicket(ticketId: string, queueKey: string): Promise<void> {
    await this.connect();
    await this.client.zRem(`matchmaking:${queueKey}`, ticketId);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.isOpen) await this.client.quit();
    if (this.subscriber.isOpen) await this.subscriber.quit();
  }

  async publish(channel: string, payload: unknown): Promise<void> {
    await this.connect();
    await this.client.publish(`multiplayer:${channel}`, JSON.stringify(payload));
  }

  async subscribe(channel: string, listener: (payload: unknown) => void): Promise<void> {
    if (!this.subscriber.isOpen) await this.subscriber.connect();
    await this.subscriber.subscribe(`multiplayer:${channel}`, (message) => {
      try {
        listener(JSON.parse(message));
      } catch {
        listener(null);
      }
    });
  }

  private async connect(): Promise<void> {
    if (!this.client.isOpen) await this.client.connect();
  }
}
