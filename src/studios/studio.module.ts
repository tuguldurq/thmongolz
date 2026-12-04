import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StudioAccessService } from './studio-access.service';
import { StudioController } from './studio.controller';
import { StudioService } from './studio.service';

@Module({
  imports: [AuthModule],
  controllers: [StudioController],
  providers: [StudioAccessService, StudioService],
  exports: [StudioAccessService, StudioService],
})
export class StudioModule {}
