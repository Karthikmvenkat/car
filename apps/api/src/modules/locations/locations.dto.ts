import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsString,
  Length,
  Max,
  Matches,
  Min,
} from 'class-validator';
const raw = ({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
  obj[key];
const trim = ({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
  typeof obj[key] === 'string'
    ? (obj[key] as string).trim().replace(/\s+/g, ' ')
    : obj[key];
export class SaveLocationDto {
  @Transform(trim) @IsString() @Length(1, 80) @Matches(/^[^\u0000-\u001f\u007f]*$/) name!: string;
  @Transform(trim) @IsString() @Length(1, 80) @Matches(/^[^\u0000-\u001f\u007f]*$/) city!: string;
  @Transform(trim) @IsString() @Length(0, 300) @Matches(/^[^\u0000-\u001f\u007f]*$/) address!: string;
  @Transform(trim) @IsString() @Length(0, 80) @Matches(/^[^\u0000-\u001f\u007f]*$/) state!: string;
  @Transform(raw) @IsBoolean() active!: boolean;
  @Transform(raw) @IsInt() @Min(0) @Max(2000000000) expectedVersion!: number;
}
export class AssignVehicleLocationsDto {
  @Transform(raw)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 100, { each: true })
  @Matches(/^[A-Za-z0-9_-]{1,100}$/, { each: true })
  locationIds!: string[];
  @Transform(raw)
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 100, { each: true })
  @Matches(/^[A-Za-z0-9_-]{1,100}$/, { each: true })
  expectedLocationIds!: string[];
}
