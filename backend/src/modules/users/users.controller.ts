import { Controller, Get, Post, Patch, Body, Delete, Param, UseGuards, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateProfissionalDto } from './dto/create-profissional.dto';
import { UpdateProfissionalDto } from './dto/update-profissional.dto';

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  findAll(@Req() req: any) {
    return this.usersService.findAll(req.user.tenantId);
  }

  @Post()
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  create(@Body() data: CreateUserDto, @Req() req: any) {
    return this.usersService.create(data, req.user.tenantId);
  }

  @Patch(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  update(@Param('id') id: string, @Body() updateData: UpdateUserDto, @Req() req: any) {
    return this.usersService.update(id, updateData, req.user.tenantId);
  }

  @Delete(':id')
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.usersService.remove(id, req.user.tenantId);
  }

  @Get('platform/profissionais')
  @Roles('SUPER_ADMIN')
  findAllProfissionais() {
    return this.usersService.findAllProfissionais();
  }

  @Post('platform/profissionais')
  @Roles('SUPER_ADMIN')
  createProfissional(@Body() data: CreateProfissionalDto) {
    return this.usersService.createProfissional(data);
  }

  @Patch('platform/profissionais/:id')
  @Roles('SUPER_ADMIN')
  updateProfissional(@Param('id') id: string, @Body() data: UpdateProfissionalDto) {
    return this.usersService.updateProfissional(id, data);
  }
}
