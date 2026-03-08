import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ required: false, example: 'tenant-default' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiProperty({ required: false, example: 'admin@condo.com' })
  @ValidateIf((o) => !o.matricula)
  @IsEmail({}, { message: 'E-mail inválido' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório' })
  email?: string;

  @ApiProperty({ required: false, example: 'ZELADOR-001' })
  @ValidateIf((o) => !o.email)
  @IsString()
  @IsNotEmpty({ message: 'A matrícula é obrigatória' })
  matricula?: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty({ message: 'A senha é obrigatória' })
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres' })
  password: string;

  @ApiProperty({ required: false, enum: ['MORADOR', 'ZELADOR', 'ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN'], example: 'ADMIN' })
  @IsOptional()
  @IsString()
  @IsIn(['MORADOR', 'ZELADOR', 'ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN'], { message: 'Portal inválido' })
  portal?: 'MORADOR' | 'ZELADOR' | 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'SUPER_ADMIN';
}
