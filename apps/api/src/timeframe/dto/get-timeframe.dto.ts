import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class GetTimeframesDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string;
}
