import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { BetaController } from './beta.controller';
import { BetaService } from './beta.service';

@Module({
  imports: [AuthModule],
  controllers: [BetaController],
  providers: [BetaService],
})
export class BetaModule {}
