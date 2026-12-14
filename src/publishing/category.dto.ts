import { IsBoolean, IsString, Length, Matches } from 'class-validator';

export class CategoryDto {
  @IsString()
  @Length(2, 64)
  name!: string;

  @IsString()
  @Length(2, 48)
  @Matches(/^[a-z0-9-]+$/)
  slug!: string;

  @IsBoolean()
  active!: boolean;
}
