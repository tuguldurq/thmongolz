import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { SubmitRankedResultDto } from './ranking.dto';
import { RankingService } from './ranking.service';

@Controller({ version: '1' })
export class RankingController {
  constructor(private readonly ranking: RankingService) {}

  @Post('games/:gameId/ranked-runs')
  @UseGuards(AuthGuard)
  startRun(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.ranking.startRun(gameId, principal.accountId);
  }

  @Post('ranked-runs/:runId/results')
  @UseGuards(AuthGuard)
  submitResult(
    @Param('runId', ParseUUIDPipe) runId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: SubmitRankedResultDto,
  ) {
    return this.ranking.submitResult(runId, principal.accountId, dto);
  }

  @Get('games/:gameId/leaderboard')
  leaderboard(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @Query('period') period?: string,
  ) {
    return this.ranking.leaderboard(gameId, period);
  }
}
