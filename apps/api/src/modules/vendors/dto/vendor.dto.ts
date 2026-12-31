import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  Equals,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsObject,
  IsUrl,
  ValidateNested,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  FUEL_TYPES,
  GSTIN_REGEX,
  MOBILE_REGEX,
  PINCODE_REGEX,
  REGISTRATION_NUMBER_REGEX,
  TRANSMISSION_TYPES,
  VEHICLE_CATEGORIES,
  normalizeMobile,
  normalizeRegistrationNumber,
} from '../vendor.constants';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const trimUpper = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);
const trimLower = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value);
const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export class RegisterVendorDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(120)
  businessName: string;

  @Transform(trim) @IsString() @MinLength(2) @MaxLength(100)
  contactPerson: string;

  @Transform(trim) @IsString() @MinLength(5) @MaxLength(300)
  address: string;

  @Transform(trim) @IsString() @MinLength(2) @MaxLength(80)
  city: string;

  @Transform(trim) @IsString() @MinLength(2) @MaxLength(80)
  state: string;

  @Transform(trim) @IsString() @Matches(PINCODE_REGEX, { message: 'Enter a valid 6-digit Indian PIN code.' })
  pincode: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : value))
  @IsString() @Matches(GSTIN_REGEX, { message: 'Enter a valid 15-character GST number (e.g. 33ABCDE1234F1Z5).' })
  gstNumber: string;

  @Transform(({ value }) => (typeof value === 'string' ? normalizeMobile(value) : value))
  @IsString() @Matches(MOBILE_REGEX, { message: 'Enter a valid 10-digit Indian mobile number.' })
  mobile: string;

  @Transform(trimLower) @IsEmail({}, { message: 'Enter a valid email address.' }) @MaxLength(160)
  email: string;

  @Transform(emptyToUndefined) @IsOptional() @IsString() @MinLength(8, { message: 'Password must be at least 8 characters.' }) @MaxLength(72)
  password?: string;

  @Transform(trim) @IsOptional() @IsString() @MinLength(1) @MaxLength(100)
  brandId?: string;

  @IsBoolean() @Equals(true, { message: 'Please accept the Terms & Conditions to continue.' })
  termsAccepted: boolean;
}

export class VendorStatusDto {
  @IsIn(['PENDING', 'UNDER_REVIEW']) status: 'PENDING' | 'UNDER_REVIEW';
}

export class VendorRemarksDto {
  @Transform(trim) @IsString() @MaxLength(2000) internalRemarks: string;
}

export class RequestVendorInfoDto {
  @Transform(trim) @IsString() @MinLength(5) @MaxLength(2000) note: string;
}

export class AssignVendorBrandsDto {
  @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsString({ each: true }) @MaxLength(100, { each: true })
  brandIds: string[];
}

export class ApproveVendorDto {
  @IsArray() @ArrayMinSize(1, { message: 'Assign at least one brand to the vendor before approving.' })
  @ArrayMaxSize(100) @ArrayUnique() @IsString({ each: true }) @MaxLength(100, { each: true })
  brandIds: string[];

  @Transform(trim) @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

export class RejectVendorDto {
  @Transform(trim) @IsString() @MinLength(3, { message: 'Give the vendor a clear rejection reason.' }) @MaxLength(1000)
  reason: string;
}

export class VendorLoginDto {
  @Transform(trimLower) @IsEmail({}, { message: 'Enter a valid email address.' }) email: string;
  @IsString() @MinLength(1) @MaxLength(72) password: string;
}

export class VendorForgotPasswordDto {
  @Transform(trimLower) @IsEmail({}, { message: 'Enter a valid email address.' }) email: string;
}

export class VendorResetPasswordDto {
  @IsString() @MinLength(20) @MaxLength(200) token: string;
  @IsString() @MinLength(8, { message: 'Password must be at least 8 characters.' }) @MaxLength(72)
  password: string;
}

export class VendorChangePasswordDto {
  @IsString() @MinLength(1) @MaxLength(72) currentPassword: string;
  @IsString() @MinLength(8, { message: 'New password must be at least 8 characters.' }) @MaxLength(72)
  newPassword: string;
}

export class VendorUpdateProfileDto {
  @Transform(trim) @IsOptional() @IsString() @MinLength(2) @MaxLength(120) businessName?: string;
  @Transform(trim) @IsOptional() @IsString() @MinLength(2) @MaxLength(100) contactPerson?: string;
  @Transform(trim) @IsOptional() @IsString() @MinLength(5) @MaxLength(300) address?: string;
  @Transform(trim) @IsOptional() @IsString() @MinLength(2) @MaxLength(80) city?: string;
  @Transform(trim) @IsOptional() @IsString() @MinLength(2) @MaxLength(80) state?: string;
  @Transform(trim) @IsOptional() @IsString() @Matches(PINCODE_REGEX, { message: 'Enter a valid 6-digit Indian PIN code.' }) pincode?: string;
  @Transform(({ value }) => (typeof value === 'string' ? normalizeMobile(value) : value))
  @IsOptional() @IsString() @Matches(MOBILE_REGEX, { message: 'Enter a valid 10-digit Indian mobile number.' }) mobile?: string;
}

export class VendorColourDto {
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(60) name: string;

  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Colour code must look like #1A2B3C.' })
  previewHex: string;

  @IsOptional() @IsIn(['solid', 'metallic', 'pearl', 'matte']) finish?: string;

  @IsOptional() @IsUrl({ protocols: ['https'], require_protocol: true }) imageUrl?: string;
}

export class CreateVendorVehicleDto {
  @IsString() @MinLength(1) @MaxLength(100) brandId: string;
  @IsString() @MinLength(1) @MaxLength(100) modelId: string;
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(80) variant: string;

  @Type(() => Number) @IsInt() @Min(1950) @Max(2100) year: number;

  @Transform(({ value }) => (typeof value === 'string' ? normalizeRegistrationNumber(value) : value))
  @IsString() @Matches(REGISTRATION_NUMBER_REGEX, { message: 'Enter a valid registration number (e.g. TN 01 AB 1234).' })
  registrationNumber: string;

  @IsIn(FUEL_TYPES, { message: `Fuel type must be one of: ${FUEL_TYPES.join(', ')}.` })
  fuelType: string;

  @IsIn(TRANSMISSION_TYPES, { message: `Transmission must be one of: ${TRANSMISSION_TYPES.join(', ')}.` })
  transmission: string;

  @IsIn(VEHICLE_CATEGORIES, { message: `Vehicle category must be one of: ${VEHICLE_CATEGORIES.join(', ')}.` })
  category: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(2) @Max(12) seatingCapacity?: number;

  @Transform(trim) @IsString() @MinLength(2) @MaxLength(40) colour: string;

  @Type(() => Number) @IsInt() @Min(1) @Max(100000000) price: number;

  @Transform(trim) @IsOptional() @IsString() @MaxLength(4000) description?: string;

  @IsOptional() @IsBoolean() availability?: boolean;

  // Filled in by the portal's auto-fill, which reads the same manufacturer
  // sources the Master Admin does. All three are optional: a vendor who types
  // the car in by hand, or whose lookup finds nothing, still submits a listing.

  /** Specification table, e.g. { "Engine": "1.0L TSI", "Power": "115 bhp" }. */
  @IsOptional() @IsObject() specifications?: Record<string, string>;

  /** Feature names, e.g. ["Sunroof", "Ventilated seats"]. */
  @IsOptional() @IsArray() @ArrayMaxSize(80) @IsString({ each: true }) @MaxLength(120, { each: true })
  features?: string[];

  /**
   * Manufacturer colours found by the lookup, as the Master Admin's Add
   * Vehicle sends them. Each carries its own photograph, which is what makes
   * a car display in photo mode rather than as a bare swatch.
   */
  @IsOptional() @IsArray() @ArrayMaxSize(24) @ValidateNested({ each: true }) @Type(() => VendorColourDto)
  colours?: VendorColourDto[];

  /** Manufacturer photographs found by the lookup, newest first. */
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsUrl({}, { each: true })
  photoUrls?: string[];
}

export class UpdateVendorVehicleDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) brandId?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) modelId?: string;
  @Transform(trim) @IsOptional() @IsString() @MinLength(1) @MaxLength(80) variant?: string;
  @Type(() => Number) @IsOptional() @IsInt() @Min(1950) @Max(2100) year?: number;

  @Transform(({ value }) => (typeof value === 'string' ? normalizeRegistrationNumber(value) : value))
  @IsOptional() @IsString() @Matches(REGISTRATION_NUMBER_REGEX, { message: 'Enter a valid registration number (e.g. TN 01 AB 1234).' })
  registrationNumber?: string;

  @IsOptional() @IsIn(FUEL_TYPES, { message: `Fuel type must be one of: ${FUEL_TYPES.join(', ')}.` }) fuelType?: string;
  @IsOptional() @IsIn(TRANSMISSION_TYPES, { message: `Transmission must be one of: ${TRANSMISSION_TYPES.join(', ')}.` }) transmission?: string;
  @IsOptional() @IsIn(VEHICLE_CATEGORIES, { message: `Vehicle category must be one of: ${VEHICLE_CATEGORIES.join(', ')}.` }) category?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(2) @Max(12) seatingCapacity?: number;
  @Transform(trim) @IsOptional() @IsString() @MinLength(2) @MaxLength(40) colour?: string;
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(100000000) price?: number;
  @Transform(trim) @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsOptional() @IsBoolean() availability?: boolean;
}

export class AdminVendorVehicleUpdateDto {
  @Transform(trim) @IsOptional() @IsString() @MinLength(1) @MaxLength(80) variant?: string;
  @Type(() => Number) @IsOptional() @IsInt() @Min(1950) @Max(2100) year?: number;

  @Transform(({ value }) => (typeof value === 'string' ? normalizeRegistrationNumber(value) : value))
  @IsOptional() @IsString() @Matches(REGISTRATION_NUMBER_REGEX, { message: 'Enter a valid registration number (e.g. TN 01 AB 1234).' })
  registrationNumber?: string;

  @IsOptional() @IsIn(FUEL_TYPES) fuelType?: string;
  @IsOptional() @IsIn(TRANSMISSION_TYPES) transmission?: string;
  @IsOptional() @IsIn(VEHICLE_CATEGORIES) category?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(2) @Max(12) seatingCapacity?: number;
  @Transform(trim) @IsOptional() @IsString() @MinLength(2) @MaxLength(40) colour?: string;
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(100000000) price?: number;
  @Transform(trim) @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsOptional() @IsBoolean() availability?: boolean;
}

export class VendorVehicleNoteDto {
  @Transform(trim) @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

export class VendorVehicleReasonDto {
  @Transform(trim) @IsString() @MinLength(3, { message: 'Give the vendor a clear reason.' }) @MaxLength(1000)
  reason: string;
}

export class BulkCommitDto {
  // @Type(Object) prevents implicit conversion from turning each row object into an empty array.
  @Type(() => Object)
  @IsArray() @ArrayMaxSize(500) @IsObject({ each: true })
  rows: Record<string, unknown>[];
}

export class VendorRegistrationLookupDto {
  @Transform(trimLower) @IsEmail() email: string;
}

export { trimUpper };
