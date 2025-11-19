import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectDatabaseService } from './project-database.service';
import { HttpClient } from '@aurora/shared';
import * as bcrypt from 'bcrypt';

import { CreateAuthUserDto } from './dto/create-auth-user.dto';
import { UpdateAuthUserDto } from './dto/update-auth-user.dto';

@Injectable()
export class AuthUsersService {
  private readonly logger = new Logger(AuthUsersService.name);
  private readonly controlPlaneClient: HttpClient;

  constructor(
    private readonly projectDb: ProjectDatabaseService,
    private readonly config: ConfigService,
  ) {
    const controlPlaneUrl = config.get<string>('controlPlane.url') || 'http://aurora-control-plane:4600';
    this.controlPlaneClient = new HttpClient({
      baseURL: controlPlaneUrl,
      timeout: 10000,
    });
  }

  async listUsers(projectId: string) {
    await this.verifyProject(projectId);

    const users = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, email, raw_user_meta_data, created_at, updated_at 
       FROM auth.users 
       ORDER BY created_at DESC`,
    );

    return users;
  }

  async getUser(projectId: string, userId: string) {
    await this.verifyProject(projectId);

    const users = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, email, raw_user_meta_data, created_at, updated_at 
       FROM auth.users 
       WHERE id = $1`,
      [userId],
    );

    if (users.length === 0) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    return users[0];
  }

  async createUser(projectId: string, dto: CreateAuthUserDto) {
    await this.verifyProject(projectId);

    const hashedPassword = dto.password ? await bcrypt.hash(dto.password, 10) : null;

    const result = await this.projectDb.executeQuery(
      projectId,
      `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       RETURNING id, email, raw_user_meta_data, created_at, updated_at`,
      [dto.email, hashedPassword, JSON.stringify(dto.metadata || {})],
    );

    // Store metadata in control plane via API
    await this.controlPlaneClient.post(`/projects/${projectId}/auth/users/metadata`, {
      userId: result[0].id,
      email: dto.email,
      metadata: dto.metadata || {},
    });

    return result[0];
  }

  async updateUser(projectId: string, userId: string, dto: UpdateAuthUserDto) {
    await this.verifyProject(projectId);

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (dto.email) {
      updates.push(`email = $${paramIndex++}`);
      params.push(dto.email);
    }

    if (dto.password) {
      const hashedPassword = await bcrypt.hash(dto.password, 10);
      updates.push(`encrypted_password = $${paramIndex++}`);
      params.push(hashedPassword);
    }

    if (dto.metadata) {
      updates.push(`raw_user_meta_data = $${paramIndex++}`);
      params.push(JSON.stringify(dto.metadata));
    }

    if (updates.length === 0) {
      return this.getUser(projectId, userId);
    }

    updates.push(`updated_at = NOW()`);
    params.push(userId);

    const result = await this.projectDb.executeQuery(
      projectId,
      `UPDATE auth.users 
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING id, email, raw_user_meta_data, created_at, updated_at`,
      params,
    );

    if (dto.email || dto.metadata) {
      await this.controlPlaneClient.patch(`/projects/${projectId}/auth/users/${userId}/metadata`, {
        ...(dto.email && { email: dto.email }),
        ...(dto.metadata && { metadata: dto.metadata }),
      });
    }

    return result[0];
  }

  async deleteUser(projectId: string, userId: string) {
    await this.verifyProject(projectId);

    await this.projectDb.executeQuery(projectId, `DELETE FROM auth.users WHERE id = $1`, [userId]);

    await this.controlPlaneClient.delete(`/projects/${projectId}/auth/users/${userId}/metadata`);

    return { message: 'User deleted successfully' };
  }

  private async verifyProject(projectId: string): Promise<void> {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}`);
    if (!response.success) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }
  }
}

