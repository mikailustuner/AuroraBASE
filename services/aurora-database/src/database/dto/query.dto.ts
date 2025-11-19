import { IsString, IsNotEmpty, IsOptional, IsArray } from 'class-validator';

export class QueryDto {
  @IsString()
  @IsNotEmpty()
  query!: string;

  @IsArray()
  @IsOptional()
  params?: any[];
}

