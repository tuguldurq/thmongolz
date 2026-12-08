import {
  VERSION_NEUTRAL,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from './auth.guard';
import { CurrentPrincipal } from './auth.decorators';
import {
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  RequestPasswordResetDto,
  ResetPasswordDto,
  UpdateProfileDto,
  VerifyEmailDto,
} from './auth.dto';
import { AuthenticatedPrincipal } from './auth.types';
import { IdentityService } from './identity.service';

@Controller({ path: 'auth', version: ['1', VERSION_NEUTRAL] })
export class AuthController {
  constructor(private readonly identity: IdentityService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() dto: RegisterDto): Promise<unknown> {
    return this.identity.register(dto);
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: LoginDto): Promise<unknown> {
    return this.identity.login(dto);
  }

  @Post('refresh')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  refresh(@Body() dto: RefreshTokenDto): Promise<unknown> {
    return this.identity.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Body() dto: RefreshTokenDto): Promise<void> {
    return this.identity.logout(dto.refreshToken);
  }

  @Post('password-reset/request')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  requestPasswordReset(@Body() dto: RequestPasswordResetDto): Promise<void> {
    return this.identity.requestPasswordReset(dto);
  }

  @Post('password-reset/confirm')
  @HttpCode(204)
  resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.identity.resetPassword(dto);
  }

  @Post('email-verification/confirm')
  @HttpCode(204)
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<void> {
    return this.identity.verifyEmail(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  me(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<unknown> {
    return this.identity.profile(principal.accountId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  updateProfile(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateProfileDto,
  ): Promise<unknown> {
    return this.identity.updateProfile(principal.accountId, dto);
  }

  @Delete('me')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @HttpCode(204)
  deleteAccount(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() request: Request,
  ): Promise<void> {
    return this.identity.deleteAccount(
      principal.accountId,
      String(request.headers['x-request-id']),
    );
  }
}
