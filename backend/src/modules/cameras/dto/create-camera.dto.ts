import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CAMERA_GRUPOS,
  CAMERA_INTEGRACOES,
  CAMERA_STATUS,
  CAMERA_STREAM_PROTOCOLS,
  CameraGrupo,
  CameraIntegracaoInput,
  CameraStatusInput,
  CameraStreamProtocolInput,
} from '../camera.constants';

export class CreateCameraDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  cameraIdExterno?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  descricao?: string;

  @IsOptional()
  @IsString()
  @IsIn(CAMERA_GRUPOS)
  grupoAcesso?: CameraGrupo;

  @IsOptional()
  @IsString()
  @IsIn(CAMERA_STATUS)
  status?: CameraStatusInput;

  @IsOptional()
  @IsString()
  @IsIn(CAMERA_INTEGRACOES)
  integracaoTipo?: CameraIntegracaoInput;

  @IsOptional()
  @IsString()
  @IsIn(CAMERA_STREAM_PROTOCOLS)
  streamProtocolo?: CameraStreamProtocolInput;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  dvrNome?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(256)
  canalDvr?: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  localInstalacao?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  rtspHost?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  rtspPort?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  rtspPath?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  rtspUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  usuarioAcesso?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  senhaAcesso?: string;

  @IsOptional()
  @IsBoolean()
  possuiInfravermelho?: boolean;

  @IsOptional()
  @IsBoolean()
  exibirTimestamp?: boolean;

  @IsOptional()
  @IsBoolean()
  permiteMorador?: boolean;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
