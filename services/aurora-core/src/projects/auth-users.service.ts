import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectDatabaseService } from './project-database.service';
import { CreateAuthUserDto } from './dto/create-auth-user.dto';
import { UpdateAuthUserDto } from './dto/update-auth-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthUsersService {
  private readonly logger = new Logger(AuthUsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly projectDb: ProjectDatabaseService,
  ) {}

  async listUsers(projectId: string) {
    // Verify project exists
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Query users from project database
    const users = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, email, raw_user_meta_data, created_at, updated_at 
       FROM auth.users 
       ORDER BY created_at DESC`,
    );

    return users;
  }

  async getUser(projectId: string, userId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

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
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const hashedPassword = dto.password ? await bcrypt.hash(dto.password, 10) : null;

    const result = await this.projectDb.executeQuery(
      projectId,
      `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       RETURNING id, email, raw_user_meta_data, created_at, updated_at`,
      [dto.email, hashedPassword, JSON.stringify(dto.metadata || {})],
    );

    // Store metadata in control plane
    await this.prisma.projectAuthUser.create({
      data: {
        projectId,
        userId: result[0].id,
        email: dto.email,
        metadata: dto.metadata || {},
      },
    });

    return result[0];
  }

  async updateUser(projectId: string, userId: string, dto: UpdateAuthUserDto) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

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

    // Update control plane metadata
    if (dto.email || dto.metadata) {
      await this.prisma.projectAuthUser.updateMany({
        where: { projectId, userId },
        data: {
          ...(dto.email && { email: dto.email }),
          ...(dto.metadata && { metadata: dto.metadata }),
        },
      });
    }

    return result[0];
  }

  async deleteUser(projectId: string, userId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    await this.projectDb.executeQuery(projectId, `DELETE FROM auth.users WHERE id = $1`, [userId]);

    // Delete from control plane
    await this.prisma.projectAuthUser.deleteMany({
      where: { projectId, userId },
    });

    return { message: 'User deleted successfully' };
  }
}

