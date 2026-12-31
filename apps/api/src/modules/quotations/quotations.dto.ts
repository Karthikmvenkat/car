import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
const raw = ({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
  obj[key];
const trim = ({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
  typeof obj[key] === 'string' ? (obj[key] as string).trim() : obj[key];
const upperState = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;
export class CreateQuotationDto {
  @Transform(raw) @IsUUID('4') requestKey!: string;
  @Transform(trim) @IsString() @Length(1, 150) vehicleSlug!: string;
  @IsOptional() @Transform(raw) @IsString() @Length(1, 100) colourId?: string;
  @Transform(trim)
  @IsString()
  @Matches(/^(?:\+91[ -]?)?[6-9]\d{9}$/)
  phone!: string;
  @Transform(trim) @IsEmail() @Length(3, 254) email!: string;
  /** Registration state from the dealer price sheet (PY / BH / TN). */
  @IsOptional()
  @Transform(upperState)
  @IsIn(['PY', 'BH', 'TN'])
  registrationState?: string;
  @Transform(raw) @IsBoolean() @Equals(true) consent!: boolean;
}
/** Staff-built quotation for a customer who never used the website form. */
export class CreateManualQuotationDto {
  @Transform(trim) @IsString() @Length(1, 150) vehicleSlug!: string;
  @IsOptional() @Transform(raw) @IsString() @Length(1, 100) colourId?: string;
  @Transform(trim)
  @IsString()
  @Matches(/^(?:\+91[ -]?)?[6-9]\d{9}$/)
  phone!: string;
  @Transform(trim) @IsEmail() @Length(3, 254) email!: string;
  @IsOptional()
  @Transform(upperState)
  @IsIn(['PY', 'BH', 'TN'])
  registrationState?: string;
  @Transform(raw) @IsBoolean() @Equals(true) consent!: boolean;
}
export class QuotationVehicleSearchDto {
  @IsOptional() @Transform(trim) @IsString() @Length(0, 80) q?: string;
}
export class QuotationPageDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
  @IsOptional() @IsIn(['NEW', 'CONTACTED', 'CLOSED']) status?:
    'NEW' | 'CONTACTED' | 'CLOSED';
}
export class QuotationVersionDto {
  @Transform(raw) @IsInt() @Min(0) @Max(2000000000) expectedVersion!: number;
}
export class QuotationStatusDto extends QuotationVersionDto {
  @IsIn(['NEW', 'CONTACTED', 'CLOSED']) status!: 'NEW' | 'CONTACTED' | 'CLOSED';
}
export class SaveQuotationSettingsDto extends QuotationVersionDto {
  @Transform(trim) @IsString() @Length(1, 150) issuerName!: string;
  @Transform(trim) @IsString() @Length(1, 500) issuerAddress!: string;
  @Transform(trim) @IsString() @Length(1, 150) issuerContact!: string;
  @Transform(trim) @IsString() @Length(0, 1000) bankingDetails!: string;
  @Transform(trim) @IsString() @Length(0, 300) companyRegistration!: string;
  @Transform(trim) @IsString() @Length(1, 3000) terms!: string;
  @Transform(raw) @IsInt() @Min(1) @Max(90) validForDays!: number;
}
export class QuotationItemDto {
  @Transform(trim) @IsString() @Length(1, 100) label!: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 300) note?: string;
  @IsIn(['CHARGE', 'DISCOUNT']) kind!: 'CHARGE' | 'DISCOUNT';
  @Transform(raw) @IsInt() @Min(0) @Max(2000000000) amountPaise!: number;
}
export class CreateQuotationRevisionDto extends QuotationVersionDto {
  @Transform(raw) @IsBoolean() @Equals(true) reviewed!: boolean;
  @Transform(trim) @IsString() @Length(1, 120) customerName!: string;
  @Transform(trim) @IsString() @Length(1, 300) customerLocation!: string;
  @Transform(trim) @IsString() @Length(1, 150) issuerName!: string;
  @Transform(trim) @IsString() @Length(1, 500) issuerAddress!: string;
  @Transform(trim) @IsString() @Length(1, 150) issuerContact!: string;
  @Transform(raw)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  validUntil!: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 120)
  deliveryEstimate?: string;
  @IsOptional()
  @Transform(raw)
  @IsString()
  @Length(0, 700000)
  vehicleImageDataUrl?: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 1000)
  bankingDetails?: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 300)
  companyRegistration?: string;
  @Transform(trim) @IsString() @Length(1, 3000) terms!: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items!: QuotationItemDto[];
}

export class DeleteQuotationsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  ids!: string[];
}
