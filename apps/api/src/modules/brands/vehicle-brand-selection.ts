import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

export const normalizeBrandName = (name: string) =>
  name.trim().replace(/\s+/g, ' ');
export class SaveVehicleBrandSelectionDto {
  @Transform(({ obj, key }) => obj[key])
  @IsInt()
  @Min(0)
  @Max(2000000000)
  expectedVersion!: number;
  @Transform(({ obj, key }) => obj[key])
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @Length(1, 60, { each: true })
  brandNames!: string[];
}

export async function requireSelectedVehicleBrand(
  db: Pick<Prisma.TransactionClient, 'vehicleBrandSelection'>,
  name: string,
) {
  const selection = await db.vehicleBrandSelection.findUnique({
    where: { id: 'default' },
  });
  const normalized = normalizeBrandName(name).toLowerCase();
  const selected = selection?.brandNames.find(
    (brand) => normalizeBrandName(brand).toLowerCase() === normalized,
  );
  if (!selected)
    throw new BadRequestException(
      'This brand is not selected for Add Car. Update the allowed brands in Brands & Models.',
    );
  return selected;
}
