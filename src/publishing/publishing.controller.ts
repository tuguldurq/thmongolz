import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentPrincipal } from '../auth/auth.decorators';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import {
  CatalogQueryDto,
  CreateGameDto,
  UpdateGameDto,
  UploadVersionFormDto,
} from './publishing.dto';
import { PublishingService } from './publishing.service';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { Idempotent } from '../common/idempotency/idempotency.interceptor';

@Controller({ path: 'studios/:studioId/games', version: '1' })
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class PublishingController {
  constructor(private readonly publishing: PublishingService) {}

  @Post()
  create(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: CreateGameDto,
  ): Promise<unknown> {
    return this.publishing.createGame(studioId, principal.accountId, dto);
  }

  @Get()
  list(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<unknown[]> {
    return this.publishing.listStudioGames(studioId, principal.accountId);
  }

  @Patch(':gameId')
  update(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateGameDto,
  ): Promise<unknown> {
    return this.publishing.updateGame(studioId, gameId, principal.accountId, dto);
  }

  @Post(':gameId/versions')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['manifest', 'package'],
      properties: {
        manifest: { type: 'string', description: 'JSON encoded game package manifest' },
        changelog: { type: 'string', maxLength: 4000 },
        package: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('package'))
  upload(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() form: UploadVersionFormDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<unknown> {
    return this.publishing.uploadVersion(studioId, gameId, principal.accountId, form, file);
  }

  @Get(':gameId/versions')
  versions(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<unknown[]> {
    return this.publishing.listVersions(studioId, gameId, principal.accountId);
  }

  @Post(':gameId/versions/:versionId/submit')
  @Idempotent()
  submit(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() request: Request,
  ): Promise<unknown> {
    return this.publishing.submitVersion(
      studioId,
      gameId,
      versionId,
      principal.accountId,
      String(request.headers['x-request-id']),
    );
  }

  @Post(':gameId/versions/:versionId/publish')
  @Idempotent()
  publish(
    @Param('studioId', ParseUUIDPipe) studioId: string,
    @Param('gameId', ParseUUIDPipe) gameId: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Req() request: Request,
  ): Promise<unknown> {
    return this.publishing.publishVersion(
      studioId,
      gameId,
      versionId,
      principal.accountId,
      String(request.headers['x-request-id']),
    );
  }
}

@Controller({ path: 'catalog/games', version: '1' })
export class CatalogController {
  constructor(private readonly publishing: PublishingService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  list(@Query() query: CatalogQueryDto): Promise<unknown> {
    return this.publishing.catalog(query);
  }

  @Get(':gameId')
  detail(@Param('gameId', ParseUUIDPipe) gameId: string): Promise<unknown> {
    return this.publishing.catalogGame(gameId);
  }
}
