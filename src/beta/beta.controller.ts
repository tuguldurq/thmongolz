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
import { CurrentPrincipal, PlatformRoles } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedPrincipal } from '../auth/auth.types';
import { BetaApplicationDto, BetaFeedbackDto, ReviewApplicationDto } from './beta.dto';
import { BetaService } from './beta.service';

@Controller({ version: '1' })
export class BetaController {
  constructor(private readonly beta: BetaService) {}

  @Get('launch/readiness')
  readiness() {
    return this.beta.readiness();
  }

  @Post('beta/applications')
  apply(@Body() dto: BetaApplicationDto) {
    return this.beta.apply(dto);
  }

  @Post('admin/beta/applications/:applicationId/review')
  @UseGuards(AuthGuard)
  @PlatformRoles('SUPPORT_ADMIN')
  review(
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() dto: ReviewApplicationDto,
  ) {
    return this.beta.review(applicationId, principal.accountId, dto);
  }

  @Get('admin/beta/applications')
  @UseGuards(AuthGuard)
  @PlatformRoles('SUPPORT_ADMIN')
  listApplications(@Query('status') status?: string) {
    return this.beta.applications(status);
  }

  @Post('beta/feedback')
  @UseGuards(AuthGuard)
  feedback(@CurrentPrincipal() principal: AuthenticatedPrincipal, @Body() dto: BetaFeedbackDto) {
    return this.beta.feedback(principal.accountId, dto);
  }
}
