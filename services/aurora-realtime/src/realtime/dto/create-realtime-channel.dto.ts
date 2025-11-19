import { IsString, IsNotEmpty, IsOptional, IsObject } from 'class-validator';

export class CreateRealtimeChannelDto {
  @IsString()
  @IsNotEmpty()
  channelId!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;
}

