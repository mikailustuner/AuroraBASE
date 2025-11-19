import { IsString, IsEmail, IsOptional, IsObject } from 'class-validator';

export class CreateAuthUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

