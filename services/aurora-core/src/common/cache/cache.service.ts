import { Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly client: Redis;
  private readonly defaultTtl: number;

  constructor(
    private readonly config: ConfigService,
    @Optional() @Inject(MetricsService) private readonly metrics?: MetricsService,
  ) {
    const redisUrl = config.get<string>('redis.url') || 'redis://localhost:6379/0';
    this.defaultTtl = 300; // 5 minutes default
    this.client = new Redis(redisUrl, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    this.client.on('error', (err) => {
      this.logger.error('Redis connection error', err);
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connected');
    });
  }

  async onModuleInit() {
    // Connection is established lazily, no need to explicitly connect
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async get<T>(key: string, cacheType: string = 'default'): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      if (!value) {
        this.metrics?.cacheMisses.inc({ cache_type: cacheType });
        return null;
      }
      this.metrics?.cacheHits.inc({ cache_type: cacheType });
      this.metrics?.cacheOperations.inc({ operation: 'get', cache_type: cacheType });
      return JSON.parse(value) as T;
    } catch (error) {
      this.logger.error(`Cache get error for key ${key}`, error);
      this.metrics?.cacheMisses.inc({ cache_type: cacheType });
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds?: number, cacheType: string = 'default'): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      const ttl = ttlSeconds ?? this.defaultTtl;
      await this.client.setex(key, ttl, serialized);
      this.metrics?.cacheOperations.inc({ operation: 'set', cache_type: cacheType });
    } catch (error) {
      this.logger.error(`Cache set error for key ${key}`, error);
    }
  }

  async delete(key: string, cacheType: string = 'default'): Promise<void> {
    try {
      await this.client.del(key);
      this.metrics?.cacheOperations.inc({ operation: 'delete', cache_type: cacheType });
    } catch (error) {
      this.logger.error(`Cache delete error for key ${key}`, error);
    }
  }

  async invalidate(pattern: string): Promise<void> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      this.logger.error(`Cache invalidate error for pattern ${pattern}`, error);
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      this.logger.error(`Cache exists error for key ${key}`, error);
      return false;
    }
  }

  getClient(): Redis {
    return this.client;
  }
}

