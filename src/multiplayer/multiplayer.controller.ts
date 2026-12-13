import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { LobbyService } from './lobby.service';
import { MatchmakingService } from './matchmaking.service';
import { Idempotent } from '../common/idempotency/idempotency.interceptor';
import {
  CreateLobbyDto,
  JoinLobbyDto,
  JoinQueueDto,
  LobbyProgressDto,
  LobbyReadyDto,
} from './multiplayer.dto';

@Controller({ version: '1' })
@UseGuards(AuthGuard)
export class MultiplayerController {
  constructor(
    private readonly lobbies: LobbyService,
    private readonly matchmaking: MatchmakingService,
  ) {}

  @Post('lobbies')
  create(@CurrentPrincipal() principal: AuthenticatedPrincipal, @Body() dto: CreateLobbyDto) {
    return this.lobbies.create(principal.accountId, dto);
  }

  @Get('lobbies')
  list(@Query('gameId', ParseUUIDPipe) gameId: string, @Query('regionId') regionId: string) {
    return this.lobbies.list(gameId, regionId);
  }

  @Get('lobbies/:lobbyId')
  state(
    @Param('lobbyId', ParseUUIDPipe) lobbyId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.lobbies.state(lobbyId, principal.accountId);
  }

  @Post('lobbies/:lobbyId/members')
  join(
    @Param('lobbyId', ParseUUIDPipe) lobbyId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: JoinLobbyDto,
  ) {
    return this.lobbies.join(lobbyId, principal.accountId, dto);
  }

  @Patch('lobbies/:lobbyId/members/me')
  ready(
    @Param('lobbyId', ParseUUIDPipe) lobbyId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: LobbyReadyDto,
  ) {
    return this.lobbies.ready(lobbyId, principal.accountId, dto);
  }

  @Delete('lobbies/:lobbyId/members/me')
  leave(
    @Param('lobbyId', ParseUUIDPipe) lobbyId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.lobbies.leave(lobbyId, principal.accountId);
  }

  @Post('lobbies/:lobbyId/start')
  start(
    @Param('lobbyId', ParseUUIDPipe) lobbyId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.lobbies.start(lobbyId, principal.accountId);
  }

  @Patch('lobbies/:lobbyId/members/me/progress')
  progress(
    @Param('lobbyId', ParseUUIDPipe) lobbyId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: LobbyProgressDto,
  ) {
    return this.lobbies.progress(lobbyId, principal.accountId, dto);
  }

  @Post('matchmaking/tickets')
  @Idempotent()
  enqueue(@CurrentPrincipal() principal: AuthenticatedPrincipal, @Body() dto: JoinQueueDto) {
    return this.matchmaking.enqueue(principal.accountId, dto);
  }

  @Get('matchmaking/tickets/:ticketId')
  ticketStatus(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.matchmaking.status(ticketId, principal.accountId);
  }

  @Delete('matchmaking/tickets/:ticketId')
  @Idempotent()
  cancel(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.matchmaking.cancel(ticketId, principal.accountId);
  }

  @Post('game-sessions/:sessionId/credentials')
  credentials(
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.matchmaking.credentials(principal.accountId, sessionId);
  }
}
