import { IsNotEmpty, IsString } from 'class-validator';

export class IniciarTarefaDto {
  @IsString()
  @IsNotEmpty()
  funcionarioId: string;
}
