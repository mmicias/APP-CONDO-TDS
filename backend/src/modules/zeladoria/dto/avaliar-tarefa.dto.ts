import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class AvaliarTarefaDto {
  @IsString()
  @IsIn(['EXCELENTE', 'BOM'])
  nota: 'EXCELENTE' | 'BOM';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comentario?: string;
}
