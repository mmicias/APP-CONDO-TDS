import { IsIn, IsString } from 'class-validator';
import { CAMERA_STATUS } from '../camera.constants';

export class UpdateCameraStatusDto {
  @IsString()
  @IsIn(CAMERA_STATUS)
  status: (typeof CAMERA_STATUS)[number];
}
