import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';

export class UpdateTimeframeDto {
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(24)
  hours?: number;

  @IsOptional()
  @IsString()
  description?: string;
}
