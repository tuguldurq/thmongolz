import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { CurrentPrincipal, PlatformRoles } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { ModerateResourceDto, ReviewVersionDto } from './admin.dto';
import { AdminService } from './admin.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Idempotent } from '../common/idempotency/idempotency.interceptor';

@Controller({ path: 'admin', version: '1' })
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('publishing/approvals')
  @PlatformRoles('PLATFORM_ADMIN')
  pendingApprovals(): Promise<unknown[]> {
    return this.admin.pendingApprovals();
  }

  @Post('publishing/versions/:versionId/review')
  @Idempotent()
  @PlatformRoles('PLATFORM_ADMIN')
  review(
    @Param('versionId', ParseUUIDPipe) versionId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: ReviewVersionDto,
    @Req() request: Request,
  ): Promise<unknown> {
    return this.admin.reviewVersion(
      versionId,
      principal,
      dto,
      String(request.headers['x-request-id']),
    );
  }

  @Post('moderation/accounts/:accountId/suspend')
  @Idempotent()
  @PlatformRoles('SUPPORT_ADMIN')
  @HttpCode(204)
  suspendAccount(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: ModerateResourceDto,
    @Req() request: Request,
  ): Promise<void> {
    return this.admin.suspendAccount(
      accountId,
      principal,
      dto,
      String(request.headers['x-request-id']),
    );
  }

  @Post('moderation/games/:gameId/suspend')
  @Idempotent()
  @PlatformRoles('SUPPORT_ADMIN')
  @HttpCode(204)
  suspendGame(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: ModerateResourceDto,
    @Req() request: Request,
  ): Promise<void> {
    return this.admin.suspendGame(gameId, principal, dto, String(request.headers['x-request-id']));
  }

  @Get('finance/audit-events')
  @PlatformRoles('FINANCE_ADMIN')
  financeAudit(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<unknown> {
    return this.admin.financeAudit(principal);
  }
}
