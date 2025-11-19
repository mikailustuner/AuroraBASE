import { IsString, IsOptional, IsObject } from 'class-validator';

export class UpdateRealtimeChannelDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;
}

