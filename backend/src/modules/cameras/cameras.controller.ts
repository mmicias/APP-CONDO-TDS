import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { CamerasService } from './cameras.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ListCamerasDto } from './dto/list-cameras.dto';
import { CreateCameraDto } from './dto/create-camera.dto';
import { UpdateCameraDto } from './dto/update-camera.dto';
import { UpdateCameraStatusDto } from './dto/update-camera-status.dto';
import { IssueCameraStreamAccessDto } from './dto/issue-camera-stream-access.dto';

@Controller('cameras')
@UseGuards(AuthGuard, RolesGuard)
export class CamerasController {
  constructor(private readonly camerasService: CamerasService) {}

  @Get()
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  listAccessible(@Query() query: ListCamerasDto, @Req() req: any) {
    return this.camerasService.listAccessible(req.user, query);
  }

  @Get(':id')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  findAccessibleById(@Param('id') id: string, @Req() req: any) {
    return this.camerasService.findAccessibleById(id, req.user);
  }

  @Post()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  create(@Body() body: CreateCameraDto, @Req() req: any) {
    return this.camerasService.create(body, req.user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  update(@Param('id') id: string, @Body() body: UpdateCameraDto, @Req() req: any) {
    return this.camerasService.update(id, body, req.user);
  }

  @Patch(':id/status')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  updateStatus(@Param('id') id: string, @Body() body: UpdateCameraStatusDto, @Req() req: any) {
    return this.camerasService.updateStatus(id, body, req.user);
  }

  @Post(':id/stream-access')
  @Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')
  issueStreamAccess(@Param('id') id: string, @Body() body: IssueCameraStreamAccessDto, @Req() req: any) {
    return this.camerasService.issueStreamAccess(id, body, req.user, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
