import { IsNotEmpty, IsString } from 'class-validator';

export class SwitchTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'O tenantId é obrigatório' })
  tenantId!: string;
}
