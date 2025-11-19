import { IsString, IsOptional, IsObject } from 'class-validator';

export class CreateRealtimeChannelDto {
  @IsString()
  channelId!: string;

  @IsString()
  name!: string;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;
}

