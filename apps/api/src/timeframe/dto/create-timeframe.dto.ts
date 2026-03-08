import { IsString, IsNumber, IsDateString, IsUUID, Min, Max } from 'class-validator';

export class CreateTimeframeDto {
  @IsUUID()
  projectId: string;

  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0.5)
  @Max(24)
  hours: number;

  @IsString()
  description: string;
}
