import { IsBoolean, IsOptional, IsObject } from 'class-validator';

export class UpdateAuthProviderDto {
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;
}

