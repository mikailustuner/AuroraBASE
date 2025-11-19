import { IsString, IsOptional } from 'class-validator';

export class UpdateRLSPolicyDto {
  @IsString()
  @IsOptional()
  operation?: string;

  @IsString()
  @IsOptional()
  definition?: string;
}

