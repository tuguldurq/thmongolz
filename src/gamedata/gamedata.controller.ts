import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { LeaderboardQueryDto, SubmitGameResultDto } from './gamedata.dto';
import { GameDataService } from './gamedata.service';

@Controller({ version: '1' })
export class GameDataController {
  constructor(private readonly gameData: GameDataService) {}

  @Post('games/:gameId/runs')
  @UseGuards(AuthGuard)
  start(
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ) {
    return this.gameData.startRun(gameId, principal.accountId);
  }

  @Post('game-runs/:runId/results')
  @UseGuards(AuthGuard)
  submit(
    @Param('runId', ParseUUIDPipe) runId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: SubmitGameResultDto,
  ) {
    return this.gameData.submitResult(runId, principal.accountId, dto);
  }

  @Get('games/:gameId/leaderboard')
  leaderboard(@Param('gameId', ParseUUIDPipe) gameId: string, @Query() query: LeaderboardQueryDto) {
    return this.gameData.leaderboard(gameId, query);
  }
}
