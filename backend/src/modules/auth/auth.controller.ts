import { Body, Controller, Post, HttpCode, HttpStatus, Get, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RequestLoginOtpDto } from './dto/request-login-otp.dto';
import { VerifyLoginOtpDto } from './dto/verify-login-otp.dto';
import { SwitchTenantDto } from './dto/switch-tenant.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async signIn(@Body() loginDto: LoginDto) {
    const identifier = loginDto.email ?? loginDto.matricula ?? '';
    return this.authService.signIn(identifier, loginDto.password, loginDto.portal, loginDto.tenantId);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login/otp/request')
  async requestLoginOtp(@Body() dto: RequestLoginOtpDto, @Req() req: any) {
    return this.authService.requestLoginOtp(
      dto.phone,
      dto.channel,
      dto.portal,
      {
        ip: req.ip,
        userAgent: req.headers?.['user-agent'] ?? '',
      },
      dto.tenantId,
    );
  }

  @HttpCode(HttpStatus.OK)
  @Post('login/otp/verify')
  async verifyLoginOtp(@Body() dto: VerifyLoginOtpDto) {
    return this.authService.verifyLoginOtp(dto.challengeId, dto.code, dto.portal);
  }

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email, dto.phone, dto.channel, dto.tenantId);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.novaSenha);
  }

  @UseGuards(AuthGuard)
  @Get('profile')
  getProfile(@Req() req: any) {
    return req.user;
  }

  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('sse-token')
  createSseToken(@Req() req: any) {
    return this.authService.createSseToken({
      sub: req.user.sub,
      email: req.user.email ?? '',
      role: req.user.role,
      tenantId: req.user.tenantId,
    });
  }

  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('switch-tenant')
  switchTenant(@Body() dto: SwitchTenantDto, @Req() req: any) {
    return this.authService.switchTenant(req.user.sub, req.user.role, dto.tenantId);
  }
}
