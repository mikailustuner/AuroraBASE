import { IsString, IsOptional } from 'class-validator';

export class UpdateEdgeFunctionDto {
  @IsString()
  @IsOptional()
  code?: string;

  @IsString()
  @IsOptional()
  status?: string;
}

