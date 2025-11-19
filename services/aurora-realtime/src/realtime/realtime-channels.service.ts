import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient, PoolManager, DatabaseConfig } from '@aurora/shared';
import { CreateRealtimeChannelDto } from './dto/create-realtime-channel.dto';
import { UpdateRealtimeChannelDto } from './dto/update-realtime-channel.dto';

@Injectable()
export class RealtimeChannelsService {
  private readonly logger = new Logger(RealtimeChannelsService.name);
  private readonly poolManager = new PoolManager();
  private readonly controlPlaneClient: HttpClient;

  constructor(private readonly config: ConfigService) {
    const controlPlaneUrl = config.get<string>('controlPlane.url') || 'http://aurora-control-plane:4600';
    this.controlPlaneClient = new HttpClient({
      baseURL: controlPlaneUrl,
      timeout: 10000,
    });
  }

  async getProjectPool(projectId: string) {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}/database`);
    
    if (!response.success || !response.data) {
      throw new NotFoundException(`Failed to get database for project ${projectId}`);
    }

    const dbInstance = response.data;
    const poolKey = `project:${projectId}`;
    
    if (this.poolManager.hasPool(poolKey)) {
      return this.poolManager.getPool(poolKey, {
        host: dbInstance.host,
        port: dbInstance.port,
        database: dbInstance.name,
        user: dbInstance.user,
        password: dbInstance.password,
      });
    }

    const config: DatabaseConfig = {
      host: dbInstance.host,
      port: dbInstance.port,
      database: dbInstance.name,
      user: dbInstance.user,
      password: dbInstance.password,
    };

    return this.poolManager.getPool(poolKey, config);
  }

  async listChannels(projectId: string) {
    await this.verifyProject(projectId);

    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT id, channel_id, name, config, created_at, updated_at 
        FROM realtime.channels 
        ORDER BY created_at DESC
      `);

      return result.rows;
    } finally {
      client.release();
    }
  }

  async getChannel(projectId: string, channelId: string) {
    await this.verifyProject(projectId);

    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const result = await client.query(
        `SELECT id, channel_id, name, config, created_at, updated_at 
         FROM realtime.channels 
         WHERE channel_id = $1`,
        [channelId],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException(`Channel ${channelId} not found`);
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async createChannel(projectId: string, dto: CreateRealtimeChannelDto) {
    await this.verifyProject(projectId);

    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const result = await client.query(
        `INSERT INTO realtime.channels (channel_id, name, config, created_at, updated_at)
         VALUES ($1, $2, $3, NOW(), NOW())
         RETURNING id, channel_id, name, config, created_at, updated_at`,
        [dto.channelId, dto.name, JSON.stringify(dto.config || {})],
      );

      await this.controlPlaneClient.post(`/projects/${projectId}/realtime/channels/metadata`, {
        channelId: dto.channelId,
        name: dto.name,
        config: dto.config || {},
      });

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async updateChannel(projectId: string, channelId: string, dto: UpdateRealtimeChannelDto) {
    await this.verifyProject(projectId);

    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const updates: string[] = [];
      const params: any[] = [];
      let paramIndex = 1;

      if (dto.name) {
        updates.push(`name = $${paramIndex++}`);
        params.push(dto.name);
      }

      if (dto.config) {
        updates.push(`config = $${paramIndex++}`);
        params.push(JSON.stringify(dto.config));
      }

      if (updates.length === 0) {
        return this.getChannel(projectId, channelId);
      }

      updates.push(`updated_at = NOW()`);
      params.push(channelId);

      const result = await client.query(
        `UPDATE realtime.channels 
         SET ${updates.join(', ')}
         WHERE channel_id = $${paramIndex}
         RETURNING id, channel_id, name, config, created_at, updated_at`,
        params,
      );

      await this.controlPlaneClient.patch(`/projects/${projectId}/realtime/channels/${channelId}/metadata`, {
        ...(dto.name && { name: dto.name }),
        ...(dto.config && { config: dto.config }),
      });

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async deleteChannel(projectId: string, channelId: string) {
    await this.verifyProject(projectId);

    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      await client.query(`DELETE FROM realtime.channels WHERE channel_id = $1`, [channelId]);

      await this.controlPlaneClient.delete(`/projects/${projectId}/realtime/channels/${channelId}/metadata`);

      return { message: 'Channel deleted successfully' };
    } finally {
      client.release();
    }
  }

  private async verifyProject(projectId: string): Promise<void> {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}`);
    if (!response.success) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }
  }
}

