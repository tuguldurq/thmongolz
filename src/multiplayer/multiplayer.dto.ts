import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateLobbyDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  gameId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  gameVersionId!: string;

  @ApiProperty({ example: 'east-asia-1' })
  @IsString()
  @Matches(/^[a-z]{2,3}-[a-z0-9-]+-[0-9]+$/)
  regionId!: string;

  @ApiProperty({ enum: ['PUBLIC', 'PRIVATE'] })
  @IsEnum(['PUBLIC', 'PRIVATE'])
  visibility!: 'PUBLIC' | 'PRIVATE';

  @ApiProperty({ minimum: 1, maximum: 500 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  maxPlayers!: number;
}

export class JoinLobbyDto {
  @ApiPropertyOptional({ description: 'Required for a private lobby' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  inviteCode?: string;
}

export class LobbyReadyDto {
  @ApiProperty()
  @IsBoolean()
  ready!: boolean;
}

export class LobbyProgressDto {
  @IsInt()
  @Min(0)
  score!: number;

  @IsInt()
  @Min(0)
  lines!: number;

  @IsInt()
  @Min(1)
  level!: number;

  @IsArray()
  board!: number[][];

  @IsBoolean()
  finished!: boolean;
}

export class JoinQueueDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  lobbyId!: string;
}

export class RegisterServerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  gameId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  gameVersionId!: string;

  @ApiProperty({ example: 'east-asia-1' })
  @IsString()
  @Matches(/^[a-z]{2,3}-[a-z0-9-]+-[0-9]+$/)
  regionId!: string;

  @ApiProperty({ format: 'uri' })
  @IsUrl({ protocols: ['https', 'wss'], require_protocol: true })
  endpoint!: string;

  @ApiPropertyOptional({ format: 'uri' })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  callbackUrl?: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  capabilities!: string[];

  @ApiProperty({ minimum: 1, maximum: 500 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  maxPlayers!: number;

  @ApiPropertyOptional({ minimum: 60, maximum: 300, default: 90 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(60)
  @Max(300)
  healthIntervalSeconds?: number;
}

export class ServerHeartbeatDto {
  @ApiProperty()
  @IsInt()
  @Min(0)
  activeSessions!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(500)
  playerCount!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  cpuPercent?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  memoryBytes?: number;

  @ApiPropertyOptional({
    minimum: 0,
    description: 'Bytes transferred since the previous heartbeat',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bandwidthBytes?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  incidentNonce?: string;
}

export class ProvisionServerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  gameVersionId!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[a-z]{2,3}-[a-z0-9-]+-[0-9]+$/)
  regionId!: string;
}

export class IntrospectSessionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(2048)
  token!: string;
}
