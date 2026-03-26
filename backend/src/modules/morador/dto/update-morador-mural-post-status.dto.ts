import { StatusMoradorMural } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateMoradorMuralPostStatusDto {
  @IsEnum(StatusMoradorMural)
  status: StatusMoradorMural;
}
