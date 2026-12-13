import { IsInt, IsString, Length, Max, Min } from 'class-validator';

export class SubmitRankedResultDto {
  @IsString()
  @Length(32, 128)
  runToken!: string;

  @IsInt()
  @Min(0)
  @Max(10_000_000)
  score!: number;

  @IsInt()
  @Min(0)
  @Max(10_000)
  lines!: number;

  @IsInt()
  @Min(1)
  @Max(1_001)
  level!: number;

  @IsInt()
  @Min(1)
  @Max(86_400)
  durationSeconds!: number;
}
