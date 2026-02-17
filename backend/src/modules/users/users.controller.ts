import { Controller, Get, Post, Patch, Body, Delete, Param, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('users') // Aqui definimos a rota que o Frontend chama
@UseGuards(AuthGuard, RolesGuard) // Proteção total
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('ADMIN') // ROTA Apenas admin lista todos os moradores
  findAll() {
    return this.usersService.findAll();
  }

  @Post()
  @Roles('ADMIN') // ROTA Apenas admin cria novos moradores
  create(@Body() data: any) {
    return this.usersService.create(data);
  }

  @Patch(':id')
  @Roles('ADMIN')  // ROTA Apenas admin edita e atualiza dados
  update(@Param('id') id: string, @Body() updateData: any) {
    return this.usersService.update(id, updateData);
  }

  @Delete(':id')
  @Roles('ADMIN') // ROTA Apenas admin remove moradores
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}