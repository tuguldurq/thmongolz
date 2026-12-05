import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateSubscriptionDto {
  @ApiProperty()
  @IsEnum(['free-monthly', 'developer-monthly', 'developer-annual'])
  planId!: 'free-monthly' | 'developer-monthly' | 'developer-annual';

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  spendingLimitCents?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 80 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  alertThresholdPercent?: number;
}

export class UpsertHostingPolicyDto {
  @ApiProperty({ minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  minInstances!: number;

  @ApiProperty({ minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  maxInstances!: number;

  @ApiProperty({ minimum: 1, maximum: 500 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  targetPlayersPerInstance!: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 75 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  scaleUpThresholdPercent?: number;

  @ApiPropertyOptional({ minimum: 60, maximum: 86400, default: 600 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(60)
  @Max(86400)
  scaleDownIdleSeconds?: number;

  @ApiProperty({ type: [String], example: ['sea-sin-1'] })
  @IsArray()
  @ArrayMaxSize(10)
  @Matches(/^[a-z]{2,3}-[a-z0-9-]+-[0-9]+$/, { each: true })
  enabledRegions!: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUrl(
    { protocols: ['https', 'wss'], require_protocol: true, allow_trailing_dot: false },
    { each: true },
  )
  egressAllowlist?: string[];
}

export class RuntimeLaunchDto {
  @ApiProperty({ enum: ['web', 'windows-x64', 'linux-x64', 'macos-arm64', 'macos-x64'] })
  @IsString()
  @MaxLength(32)
  platform!: 'web' | 'windows-x64' | 'linux-x64' | 'macos-arm64' | 'macos-x64';
}

export class HostingLifecycleDto {
  @ApiProperty()
  @IsString()
  @MaxLength(100)
  orchestratorId!: string;

  @ApiProperty({
    enum: ['PROVISIONING', 'HEALTHY', 'DRAINING', 'TERMINATING', 'STOPPED', 'FAILED'],
  })
  @IsEnum(['PROVISIONING', 'HEALTHY', 'DRAINING', 'TERMINATING', 'STOPPED', 'FAILED'])
  state!: 'PROVISIONING' | 'HEALTHY' | 'DRAINING' | 'TERMINATING' | 'STOPPED' | 'FAILED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}

export class UsageSummaryQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;
}
