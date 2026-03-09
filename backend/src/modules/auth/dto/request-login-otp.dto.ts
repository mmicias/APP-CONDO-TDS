import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { sanitizePhone, sanitizeSlug } from '../../../common/sanitize.util';

export class RequestLoginOtpDto {
  @ApiProperty({ required: false, example: 'tenant-default' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeSlug(value))
  tenantId?: string;

  @ApiProperty({ example: '+5511999999999' })
  @IsString()
  @IsNotEmpty({ message: 'O telefone é obrigatório' })
  @Transform(({ value }) => sanitizePhone(value))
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
