import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StudioModule } from '../studios/studio.module';
import { AutoscalingService } from './autoscaling.service';
import { HostingController } from './hosting.controller';
import { HostingService } from './hosting.service';
import { MeteringService } from './metering.service';
import { ServerSecurityService } from '../multiplayer/server-security.service';
import { PublishingModule } from '../publishing/publishing.module';

@Module({
  imports: [AuthModule, StudioModule, PublishingModule],
  controllers: [HostingController],
  providers: [HostingService, MeteringService, AutoscalingService, ServerSecurityService],
  exports: [HostingService],
})
export class HostingModule {}
