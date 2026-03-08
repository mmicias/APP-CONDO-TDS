import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestLoginOtpDto {
  @ApiProperty({ required: false, example: 'tenant-default' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiProperty({ example: '+5511999999999' })
  @IsString()
  @IsNotEmpty({ message: 'O telefone é obrigatório' })
  phone: string;

  @ApiProperty({ required: false, enum: ['SMS', 'WHATSAPP'], example: 'WHATSAPP' })
  @IsOptional()
  @IsString()
  @IsIn(['SMS', 'WHATSAPP'], { message: 'Canal OTP inválido' })
  channel?: 'SMS' | 'WHATSAPP';

  @ApiProperty({ required: false, enum: ['MORADOR'], example: 'MORADOR' })
  @IsOptional()
  @IsString()
  @IsIn(['MORADOR'], { message: 'Portal inválido para OTP' })
  portal?: 'MORADOR';
}
