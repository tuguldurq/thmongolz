import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StudioModule } from '../studios/studio.module';
import { LobbyService } from './lobby.service';
import { MatchmakingService } from './matchmaking.service';
import { MultiplayerController } from './multiplayer.controller';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';
import { RedisCoordinationService } from './redis-coordination.service';
import { ServerController } from './server.controller';
import { ServerSecurityService } from './server-security.service';
import { ServerService } from './server.service';
import { SessionTokenService } from './session-token.service';
import { HostingModule } from '../hosting/hosting.module';

@Module({
  imports: [AuthModule, StudioModule, HostingModule],
  controllers: [MultiplayerController, ServerController],
  providers: [
    LobbyService,
    MatchmakingService,
    RealtimeGateway,
    RealtimeService,
    RedisCoordinationService,
    ServerSecurityService,
    ServerService,
    SessionTokenService,
  ],
})
export class MultiplayerModule {}
