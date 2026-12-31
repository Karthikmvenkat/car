import { IsObject } from 'class-validator';

export class SaveHomeShowcaseDto {
  /** Body style to vehicle id. An empty value clears that body type's pin. */
  @IsObject()
  values!: Record<string, string>;
}
