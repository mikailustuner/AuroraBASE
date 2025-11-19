import { IsString, IsBoolean, IsOptional, IsObject } from 'class-validator';

export class CreateAuthProviderDto {
  @IsString()
  type!: string; // google, github, etc.

  @IsString()
  providerId!: string;

  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsObject()
  config!: Record<string, any>; // OAuth client ID, secret, etc.
}

