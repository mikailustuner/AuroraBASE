import { IsString, IsNotEmpty } from 'class-validator';

export class CreateEdgeFunctionDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  code!: string;
}

