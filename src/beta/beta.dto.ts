import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class BetaApplicationDto {
  @ApiProperty({ enum: ['DEVELOPER', 'TESTER'] })
  @IsEnum(['DEVELOPER', 'TESTER'])
  applicantType!: 'DEVELOPER' | 'TESTER';

  @ApiProperty({ format: 'email' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 2, maxLength: 80 })
  @IsString()
  @Length(2, 80)
  displayName!: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  studioName?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  gameSummary?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  engine?: string;

  @ApiPropertyOptional({ example: 'sea-sin-1' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z]{2,3}-[a-z0-9-]+-[0-9]+$/)
  regionId?: string;

  @ApiProperty()
  @IsBoolean()
  acceptTerms!: boolean;

  @ApiProperty()
  @IsBoolean()
  acceptPrivacy!: boolean;

  @ApiProperty()
  @IsBoolean()
  adultConfirmed!: boolean;
}

export class BetaFeedbackDto {
  @ApiProperty({ enum: ['BUG', 'PERFORMANCE', 'USABILITY', 'DEVELOPER', 'MODERATION'] })
  @IsEnum(['BUG', 'PERFORMANCE', 'USABILITY', 'DEVELOPER', 'MODERATION'])
  category!: 'BUG' | 'PERFORMANCE' | 'USABILITY' | 'DEVELOPER' | 'MODERATION';

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  gameId?: string;

  @ApiProperty({ maxLength: 200 })
  @IsString()
  @MaxLength(200)
  summary!: string;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  details?: string;
}

export class ReviewApplicationDto {
  @ApiProperty({ enum: ['UNDER_REVIEW', 'APPROVED', 'WAITLISTED', 'REJECTED'] })
  @IsEnum(['UNDER_REVIEW', 'APPROVED', 'WAITLISTED', 'REJECTED'])
  status!: 'UNDER_REVIEW' | 'APPROVED' | 'WAITLISTED' | 'REJECTED';

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}
