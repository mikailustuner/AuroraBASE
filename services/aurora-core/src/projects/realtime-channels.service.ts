import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectDatabaseService } from './project-database.service';
import { CreateRealtimeChannelDto } from './dto/create-realtime-channel.dto';

@Injectable()
export class RealtimeChannelsService {
  private readonly logger = new Logger(RealtimeChannelsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly projectDb: ProjectDatabaseService,
  ) {}

  async listChannels(projectId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Query from project database
    const channels = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, channel_id, name, config, created_at, updated_at 
       FROM realtime.channels 
       ORDER BY created_at DESC`,
    );

    // Get subscription counts
    const channelsWithCounts = await Promise.all(
      channels.map(async (channel: any) => {
        const subscriptions = await this.projectDb.executeQuery(
          projectId,
          `SELECT COUNT(*) as count 
           FROM realtime.subscriptions 
           WHERE channel_id = $1`,
          [channel.channel_id],
        );
        return {
          ...channel,
          subscriptionCount: parseInt(subscriptions[0]?.count || '0', 10),
        };
      }),
    );

    return channelsWithCounts;
  }

  async getChannel(projectId: string, channelId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const channels = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, channel_id, name, config, created_at, updated_at 
       FROM realtime.channels 
       WHERE channel_id = $1`,
      [channelId],
    );

    if (channels.length === 0) {
      throw new NotFoundException(`Channel ${channelId} not found`);
    }

    // Get subscriptions
    const subscriptions = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, user_id, created_at 
       FROM realtime.subscriptions 
       WHERE channel_id = $1
       ORDER BY created_at DESC`,
      [channelId],
    );

    return {
      ...channels[0],
      subscriptions,
      subscriptionCount: subscriptions.length,
    };
  }

  async createChannel(projectId: string, dto: CreateRealtimeChannelDto) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const result = await this.projectDb.executeQuery(
      projectId,
      `INSERT INTO realtime.channels (channel_id, name, config, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       RETURNING id, channel_id, name, config, created_at, updated_at`,
      [dto.channelId, dto.name, JSON.stringify(dto.config || {})],
    );

    // Store in control plane
    await this.prisma.projectRealtimeChannel.create({
      data: {
        projectId,
        channelId: dto.channelId,
        name: dto.name,
        config: dto.config || {},
      },
    });

    return result[0];
  }

  async deleteChannel(projectId: string, channelId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Delete subscriptions first
    await this.projectDb.executeQuery(
      projectId,
      `DELETE FROM realtime.subscriptions WHERE channel_id = $1`,
      [channelId],
    );

    // Delete channel
    await this.projectDb.executeQuery(
      projectId,
      `DELETE FROM realtime.channels WHERE channel_id = $1`,
      [channelId],
    );

    // Delete from control plane
    await this.prisma.projectRealtimeChannel.deleteMany({
      where: { projectId, channelId },
    });

    return { message: 'Channel deleted successfully' };
  }

  async getSubscriptions(projectId: string, channelId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const subscriptions = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, user_id, created_at 
       FROM realtime.subscriptions 
       WHERE channel_id = $1
       ORDER BY created_at DESC`,
      [channelId],
    );

    return subscriptions;
  }
}

