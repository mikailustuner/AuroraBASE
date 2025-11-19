import { randomBytes } from 'crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class KeysService {
  constructor(private readonly prisma: PrismaService) {}

  async seedProjectKeys(projectId: string) {
    await this.prisma.apiKey.createMany({
      data: [
        { projectId, type: 'public', key: this.generateKey('pub') },
        { projectId, type: 'service', key: this.generateKey('svc') },
      ],
    });
  }

  rotate(projectId: string, type: 'public' | 'service' | 'admin') {
    return this.prisma.apiKey.upsert({
      where: { projectId_type: { projectId, type } },
      update: { key: this.generateKey(type.substring(0, 3)), rotatedAt: new Date() },
      create: { projectId, type, key: this.generateKey(type.substring(0, 3)) },
    });
  }

  private generateKey(prefix: string) {
    return `${prefix}_${randomBytes(24).toString('hex')}`;
  }

  async rotateJwtSecret(projectId: string) {
    const secret = randomBytes(32).toString('hex');
    await this.prisma.project.update({ where: { id: projectId }, data: { jwtSecret: secret } });
    return secret;
  }
}