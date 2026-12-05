import { Body, Controller, Headers, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import {
  ProvisionServerDto,
  RegisterServerDto,
  ServerHeartbeatDto,
  IntrospectSessionDto,
} from './multiplayer.dto';
import { ServerService } from './server.service';
import { Idempotent } from '../common/idempotency/idempotency.interceptor';

@Controller({ version: '1' })
export class ServerController {
  constructor(private readonly servers: ServerService) {}

  @Post('servers/registrations')
  @UseGuards(AuthGuard)
  @Idempotent()
  register(@CurrentPrincipal() principal: AuthenticatedPrincipal, @Body() dto: RegisterServerDto) {
    return this.servers.register(principal.accountId, dto);
  }

  @Post('games/:gameId/servers/provision')
  @UseGuards(AuthGuard)
  @Idempotent()
  provision(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: ProvisionServerDto,
  ) {
    return this.servers.provision(principal.accountId, gameId, dto);
  }

  @Post('servers/:serverId/capabilities/rotate')
  @UseGuards(AuthGuard)
  @Idempotent()
  rotate(
    @Param('serverId', ParseUUIDPipe) serverId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.servers.rotateCapability(serverId, principal.accountId);
  }

  @Post('servers/:serverId/heartbeat')
  heartbeat(
    @Param('serverId', ParseUUIDPipe) serverId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() dto: ServerHeartbeatDto,
  ) {
    return this.servers.heartbeat(serverId, authorization?.replace(/^Bearer\s+/i, '') ?? '', dto);
  }

  @Post('servers/:serverId/sessions/introspect')
  introspect(
    @Param('serverId', ParseUUIDPipe) serverId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() dto: IntrospectSessionDto,
  ) {
    return this.servers.introspect(
      serverId,
      authorization?.replace(/^Bearer\s+/i, '') ?? '',
      dto.token,
    );
  }
}
