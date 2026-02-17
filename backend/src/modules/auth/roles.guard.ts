import { Injectable, CanActivate, ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();

    // Se o user não existe, o AuthGuard não foi executado ou falhou
    if (!user) {
      console.error('ERRO: RolesGuard executado sem o AuthGuard prévio.');
      throw new UnauthorizedException('Usuário não autenticado.');
    }

    const hasRole = requiredRoles.some((role) => 
      user.role?.toUpperCase() === role.toUpperCase()
    );

    if (!hasRole) {
      throw new ForbiddenException(`Acesso restrito. Requer: ${requiredRoles}`);
    }

    return true;
  }
}