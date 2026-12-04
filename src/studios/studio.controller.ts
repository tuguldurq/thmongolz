import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { AcceptInvitationDto, CreateStudioDto, InviteMemberDto } from './studio.dto';
import { StudioService } from './studio.service';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller({ path: 'studios', version: '1' })
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class StudioController {
  constructor(private readonly studios: StudioService) {}

  @Post()
  create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateStudioDto,
  ): Promise<unknown> {
    return this.studios.create(principal.accountId, dto);
  }

  @Get()
  list(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<unknown[]> {
    return this.studios.listForAccount(principal.accountId);
  }

  @Post(':studioId/invitations')
  invite(
    @Param('studioId') studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: InviteMemberDto,
  ): Promise<{ invitationId: string }> {
    return this.studios.invite(studioId, principal.accountId, dto);
  }

  @Post('invitations/accept')
  accept(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: AcceptInvitationDto,
  ): Promise<void> {
    return this.studios.accept(principal.accountId, principal.email, dto);
  }

  @Get(':studioId/members')
  members(
    @Param('studioId') studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<unknown[]> {
    return this.studios.listMembers(studioId, principal.accountId);
  }
}
