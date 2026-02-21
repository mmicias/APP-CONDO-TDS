import { StatusMoradorAviso } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateMoradorAvisoStatusDto {
  @IsEnum(StatusMoradorAviso)
  status: StatusMoradorAviso;
}
