import { IsString, IsBoolean, IsOptional, IsObject } from 'class-validator';

export class CreateAuthProviderDto {
  @IsString()
  type!: string;

  @IsString()
  providerId!: string;

  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsObject()
  config!: Record<string, any>;
}

