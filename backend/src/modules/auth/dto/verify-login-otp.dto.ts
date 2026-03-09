import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyLoginOtpDto {
  @ApiProperty({ example: '4ca45046-5e75-4b3b-b8af-c0f7faf7a8f0' })
  @IsUUID('4', { message: 'challengeId inválido' })
  challengeId: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'Código OTP inválido' })
  @Transform(({ value }) => String(value ?? '').replace(/\D/g, '').slice(0, 6))
  code: string;

  @ApiProperty({ required: false, enum: ['MORADOR'], example: 'MORADOR' })
  @IsOptional()
  @IsString()
  @IsIn(['MORADOR'], { message: 'Portal inválido para OTP' })
  portal?: 'MORADOR';
}
