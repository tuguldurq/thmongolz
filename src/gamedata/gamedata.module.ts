import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GameDataController } from './gamedata.controller';
import { GameDataService } from './gamedata.service';

@Module({
  imports: [AuthModule],
  controllers: [GameDataController],
  providers: [GameDataService],
})
export class GameDataModule {}
