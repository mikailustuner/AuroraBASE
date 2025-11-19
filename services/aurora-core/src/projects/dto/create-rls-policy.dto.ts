import { IsString, IsNotEmpty } from 'class-validator';

export class CreateRLSPolicyDto {
  @IsString()
  @IsNotEmpty()
  policyId!: string;

  @IsString()
  @IsNotEmpty()
  tableName!: string;

  @IsString()
  @IsNotEmpty()
  operation!: string; // SELECT, INSERT, UPDATE, DELETE, ALL

  @IsString()
  @IsNotEmpty()
  definition!: string; // Policy SQL definition
}

