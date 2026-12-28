import { Transform } from 'class-transformer';
import {
  IsInt,
  IsString,
  Length,
  Max,
  Min,
  Matches,
  ValidateIf,
} from 'class-validator';
const raw = ({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
  obj[key];
const trim = ({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
  typeof obj[key] === 'string' ? (obj[key] as string).trim() : obj[key];
export class SaveSiteBrandingDto {
  @Transform(raw) @IsInt() @Min(0) @Max(2000000000) expectedVersion!: number;
  @Transform(trim)
  @IsString()
  @Length(1, 60)
  @Matches(/^[^\u0000-\u001f\u007f]+$/)
  siteName!: string;
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  @Matches(/^[^\u0000-\u001f\u007f]+$/)
  websiteTitle!: string;
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  @Matches(/^[^\u0000-\u001f\u007f]+$/)
  adminTitle!: string;
  @ValidateIf((_, value) => value !== undefined)
  @Transform(raw)
  @IsString()
  @Length(0, 700000)
  iconDataUrl?: string;
}
