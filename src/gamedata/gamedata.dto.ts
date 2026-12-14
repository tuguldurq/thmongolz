import { Type } from 'class-transformer';
import { IsIn, IsInt, IsObject, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class SubmitGameResultDto {
  @IsString()
  @Length(32, 128)
  runToken!: string;

  @IsInt()
  @Min(0)
  @Max(10_000_000)
  score!: number;

  @IsInt()
  @Min(1)
  @Max(86_400)
  durationSeconds!: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class LeaderboardQueryDto {
  @IsOptional()
  @IsIn(['all', 'week'])
  @IsString()
  period?: 'all' | 'week';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;
}
