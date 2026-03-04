import { IsDateString, IsOptional } from 'class-validator';

export class ListChecklistSemanalDto {
  @IsOptional()
  @IsDateString()
  weekStart?: string;
}
