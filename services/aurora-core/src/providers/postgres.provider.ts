import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { randomBytes } from 'crypto';

@Injectable()
export class PostgresProvider implements OnModuleDestroy {
  private readonly logger = new Logger(PostgresProvider.name);
  private readonly adminPool: Pool;
  private readonly host: string;
  private readonly port: number;

  constructor(config: ConfigService) {
    const connectionString = config.get<string>('databaseUrl');
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    
    // Parse connection string to extract host and port
    // Format: postgresql://user:password@host:port/database
    // Note: We use regex instead of URL constructor to handle special characters in passwords
    try {
      // Extract host and port from connection string
      // Match: postgresql://...@host:port/ or postgresql://...@host/
      const hostPortMatch = connectionString.match(/@([^:/]+)(?::(\d+))?\//);
      if (hostPortMatch) {
        this.host = hostPortMatch[1];
        this.port = hostPortMatch[2] ? parseInt(hostPortMatch[2], 10) : 5432;
      } else {
        // Fallback: try URL constructor (may fail with special chars in password)
        try {
          const url = new URL(connectionString);
          this.host = url.hostname;
          this.port = parseInt(url.port || '5432', 10);
        } catch {
          // Last resort: use defaults
          this.host = 'postgres';
          this.port = 5432;
          this.logger.warn(`Could not parse DATABASE_URL, using defaults: host=${this.host}, port=${this.port}`);
        }
      }
    } catch (error) {
      this.logger.error(`Error parsing DATABASE_URL`, error);
      // Default values if parsing fails
      this.host = 'postgres';
      this.port = 5432;
      this.logger.warn(`Using default host: ${this.host}, port: ${this.port}`);
    }
    
    this.adminPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

      this.adminPool.on('error', (err: Error) => {
        this.logger.error('Unexpected error on idle client', err);
      });
  }

  async onModuleDestroy() {
    await this.adminPool.end();
  }

  async ensureDatabase(name: string) {
    this.logger.log(`Ensuring database ${name}`);
    const client = await this.adminPool.connect();
    try {
      await client.query(`CREATE DATABASE "${name}"`).catch((err) => {
      if (err.code !== '42P04') throw err;
    });
    } finally {
      client.release();
    }
  }

  async provisionProjectDatabase(slug: string) {
    const dbName = `aurora_${slug}`;
    const role = `aurora_${slug}_srv`;
    const password = randomBytes(16).toString('hex');

    await this.ensureDatabase(dbName);
    
    const client = await this.adminPool.connect();
    try {
      // Use parameterized queries to prevent SQL injection
      await client.query(
        `DO $$ 
        BEGIN 
          IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = $1) THEN 
            EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L', $1, $2);
          ELSE 
            EXECUTE format('ALTER ROLE %I WITH PASSWORD %L', $1, $2);
          END IF; 
        END$$;`,
        [role, password],
    );
      
      await client.query(`GRANT ALL PRIVILEGES ON DATABASE "${dbName}" TO ${role}`);
    } finally {
      client.release();
    }

    return {
      id: dbName,
      name: dbName,
      user: role,
      password,
      host: this.host,
      port: this.port,
    };
  }

  async getDatabase(slug: string) {
    const dbName = `aurora_${slug}`;
    const role = `aurora_${slug}_srv`;
    
    // Try to get password from database or return existing connection info
    // For now, we'll query the database to get the role password
    // In production, this should be stored securely (e.g., in Vault)
    const client = await this.adminPool.connect();
    try {
      // Check if database and role exist
      const dbResult = await client.query(
        'SELECT datname FROM pg_database WHERE datname = $1',
        [dbName]
      );
      
      if (dbResult.rows.length === 0) {
        throw new Error(`Database ${dbName} does not exist`);
      }

      // For now, return connection info (password should be retrieved from secure storage)
      // This is a simplified version - in production, use Vault or similar
      return {
        id: dbName,
        name: dbName,
        user: role,
        password: '', // Password should be retrieved from secure storage
        host: this.host,
        port: this.port,
      };
    } finally {
      client.release();
    }
  }
}