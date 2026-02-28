import { IsIn, IsString } from 'class-validator';

export class UpdateOcorrenciaStatusDto {
  @IsString()
  @IsIn(['ABERTO', 'EM_ANDAMENTO', 'RESOLVIDO'])
  status: string;
}
