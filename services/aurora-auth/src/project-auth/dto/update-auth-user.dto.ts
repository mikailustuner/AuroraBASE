import { IsEmail, IsOptional, IsObject, IsString } from 'class-validator';

export class UpdateAuthUserDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

