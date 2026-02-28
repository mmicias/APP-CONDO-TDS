import { Controller, Get, Post, Patch, Body, Delete, Param, UseGuards, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('ADMIN')
  findAll(@Req() req: any) {
    return this.usersService.findAll(req.user.tenantId);
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() data: CreateUserDto, @Req() req: any) {
    return this.usersService.create(data, req.user.tenantId);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() updateData: UpdateUserDto, @Req() req: any) {
    return this.usersService.update(id, updateData, req.user.tenantId);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.usersService.remove(id, req.user.tenantId);
  }
}
