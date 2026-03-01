import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWhatsappGrupoSolicitacaoDto {
  @IsString()
  @MaxLength(25)
  telefoneContato: string;

  @IsOptional()
  @IsString()
  @MaxLength(600)
  observacaoMorador?: string;
}
