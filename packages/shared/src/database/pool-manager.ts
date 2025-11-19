import { Pool } from 'pg';
import { DatabaseConfig, createPool } from './connection';

export class PoolManager {
  private pools = new Map<string, Pool>();

  getPool(key: string, config: DatabaseConfig): Pool {
    if (this.pools.has(key)) {
      return this.pools.get(key)!;
    }

    const pool = createPool(config);
    this.pools.set(key, pool);
    return pool;
  }

  async closePool(key: string): Promise<void> {
    const pool = this.pools.get(key);
    if (pool) {
      await pool.end();
      this.pools.delete(key);
    }
  }

  async closeAll(): Promise<void> {
    const closePromises = Array.from(this.pools.keys()).map((key) => this.closePool(key));
    await Promise.all(closePromises);
  }

  hasPool(key: string): boolean {
    return this.pools.has(key);
  }
}

