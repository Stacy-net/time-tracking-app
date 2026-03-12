import { IsString, IsNumber, IsOptional, Min, Max, IsUUID } from 'class-validator';

export class UpdateTimeframeDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(24)
  hours?: number;

  @IsOptional()
  @IsString()
  description?: string;
}
