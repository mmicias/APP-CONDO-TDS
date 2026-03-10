import { IsBoolean } from 'class-validator';

export class SetCondominioStatusDto {
  @IsBoolean()
  ativo!: boolean;
}
