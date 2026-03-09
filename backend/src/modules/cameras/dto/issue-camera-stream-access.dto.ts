import { IsIn, IsOptional, IsString } from 'class-validator';
import { CAMERA_STREAM_PROTOCOLS } from '../camera.constants';

export class IssueCameraStreamAccessDto {
  @IsOptional()
  @IsString()
  @IsIn(CAMERA_STREAM_PROTOCOLS)
  preferredProtocol?: (typeof CAMERA_STREAM_PROTOCOLS)[number];
}
