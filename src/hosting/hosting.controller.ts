import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { Environment } from '../config/env';
import { Idempotent } from '../common/idempotency/idempotency.interceptor';
import {
  HostingLifecycleDto,
  RuntimeLaunchDto,
  UpdateSubscriptionDto,
  UpsertHostingPolicyDto,
  UsageSummaryQueryDto,
} from './hosting.dto';
import { HostingService } from './hosting.service';

@Controller({ version: '1' })
export class HostingController {
  constructor(
    private readonly hosting: HostingService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  @Get('hosting/plans')
  plans() {
    return this.hosting.plans();
  }

  @Get('runtime/:launchId/:token/*assetPath')
  async runtimeAsset(
    @Param('launchId', ParseUUIDPipe) launchId: string,
    @Param('token') token: string,
    @Param('assetPath') assetPath: string[],
    @Res() response: Response,
  ): Promise<void> {
    const asset = await this.hosting.runtimeAsset(launchId, token, assetPath.join('/'));
    response.type(asset.mediaType ?? 'application/octet-stream');
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.end(asset.contents);
  }

  @Get('studios/:studioId/hosting/subscription')
  @UseGuards(AuthGuard)
  subscription(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.hosting.subscription(studioId, principal.accountId);
  }

  @Put('studios/:studioId/hosting/subscription')
  @UseGuards(AuthGuard)
  updateSubscription(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateSubscriptionDto,
  ) {
    return this.hosting.updateSubscription(studioId, principal.accountId, dto);
  }

  @Put('games/:gameId/hosting/policy')
  @UseGuards(AuthGuard)
  updatePolicy(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpsertHostingPolicyDto,
  ) {
    return this.hosting.upsertPolicy(gameId, principal.accountId, dto);
  }

  @Get('games/:gameId/hosting/policy')
  @UseGuards(AuthGuard)
  policy(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.hosting.policy(gameId, principal.accountId);
  }

  @Post('games/:gameId/runtime/launch')
  @UseGuards(AuthGuard)
  launch(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: RuntimeLaunchDto,
  ) {
    return this.hosting.runtimeLaunch(gameId, principal.accountId, dto);
  }

  @Get('games/:gameId/servers')
  @UseGuards(AuthGuard)
  servers(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.hosting.servers(gameId, principal.accountId);
  }

  @Get('studios/:studioId/hosting/usage')
  @UseGuards(AuthGuard)
  usage(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: UsageSummaryQueryDto,
  ) {
    return this.hosting.usage(studioId, principal.accountId, query);
  }

  @Delete('games/:gameId/servers/:serverId')
  @UseGuards(AuthGuard)
  @Idempotent()
  drain(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @Param('serverId', ParseUUIDPipe) serverId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() request: Request,
  ) {
    return this.hosting.drainServer(
      serverId,
      gameId,
      principal.accountId,
      String(request.headers['x-request-id']),
    );
  }

  @Post('orchestrator/servers/:serverId/lifecycle')
  lifecycle(
    @Param('serverId', ParseUUIDPipe) serverId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() dto: HostingLifecycleDto,
  ) {
    return this.hosting.recordLifecycle(
      serverId,
      authorization?.replace(/^Bearer\s+/i, '') ?? '',
      this.config.get('SERVER_ORCHESTRATOR_TOKEN', { infer: true }) || '',
      dto,
    );
  }
}
