import { Module } from '@nestjs/common';
import { RealtimeChannelsService } from './realtime-channels.service';
import { RealtimeChannelsController } from './realtime-channels.controller';

@Module({
  controllers: [RealtimeChannelsController],
  providers: [RealtimeChannelsService],
  exports: [RealtimeChannelsService],
})
export class RealtimeModule {}

