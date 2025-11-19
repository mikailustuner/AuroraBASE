import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { RealtimeChannelsService } from './realtime-channels.service';
import { CreateRealtimeChannelDto } from './dto/create-realtime-channel.dto';
import { UpdateRealtimeChannelDto } from './dto/update-realtime-channel.dto';
import { AuthGuard } from './auth.guard';

@Controller('projects/:projectId/realtime/channels')
@UseGuards(AuthGuard)
export class RealtimeChannelsController {
  constructor(private readonly realtimeChannelsService: RealtimeChannelsService) {}

  @Get()
  async listChannels(@Param('projectId') projectId: string) {
    return this.realtimeChannelsService.listChannels(projectId);
  }

  @Get(':channelId')
  async getChannel(@Param('projectId') projectId: string, @Param('channelId') channelId: string) {
    return this.realtimeChannelsService.getChannel(projectId, channelId);
  }

  @Post()
  async createChannel(@Param('projectId') projectId: string, @Body() dto: CreateRealtimeChannelDto) {
    return this.realtimeChannelsService.createChannel(projectId, dto);
  }

  @Patch(':channelId')
  async updateChannel(
    @Param('projectId') projectId: string,
    @Param('channelId') channelId: string,
    @Body() dto: UpdateRealtimeChannelDto,
  ) {
    return this.realtimeChannelsService.updateChannel(projectId, channelId, dto);
  }

  @Delete(':channelId')
  async deleteChannel(@Param('projectId') projectId: string, @Param('channelId') channelId: string) {
    return this.realtimeChannelsService.deleteChannel(projectId, channelId);
  }
}

