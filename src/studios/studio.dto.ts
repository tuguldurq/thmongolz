import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsString, Length, Matches, MaxLength } from 'class-validator';

export class CreateStudioDto {
  @ApiProperty({ minLength: 2, maxLength: 80 })
  @IsString()
  @Length(2, 80)
  name!: string;

  @ApiProperty({ minLength: 3, maxLength: 48, pattern: '^[a-z0-9-]+$' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @Length(3, 48)
  @Matches(/^[a-z0-9-]+$/)
  slug!: string;
}

export class InviteMemberDto {
  @ApiProperty({ format: 'email' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ enum: ['ADMIN', 'DEVELOPER', 'VIEWER'] })
  @IsEnum(['ADMIN', 'DEVELOPER', 'VIEWER'])
  role!: 'ADMIN' | 'DEVELOPER' | 'VIEWER';
}

export class AcceptInvitationDto {
  @ApiProperty({ minLength: 32, maxLength: 512 })
  @IsString()
  @Length(32, 512)
  token!: string;
}
