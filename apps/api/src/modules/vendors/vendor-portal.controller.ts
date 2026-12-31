import {
  Body, Controller, Delete, ForbiddenException, Get, Header, Param, Post, Put, Query, StreamableFile, UploadedFile, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { VendorAccountService } from './vendor-account.service';
import { VendorVehiclesService } from './vendor-vehicles.service';
import { PriceListService } from '../configurator/price-list.service';
import { discoverManufacturerPhotos } from '../configurator/images/manufacturer-photos';
import { lookupVariants } from '../configurator/discovery/variant-lookup';
import { lookupVehicleDetails } from '../configurator/discovery/vehicle-details-lookup';
import {
  BulkCommitDto,
  CreateVendorVehicleDto,
  UpdateVendorVehicleDto,
  VendorChangePasswordDto,
  VendorUpdateProfileDto,
} from './dto/vendor.dto';

const MAX_VENDOR_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VENDOR_EXCEL_BYTES = 10 * 1024 * 1024;

@ApiTags('Vendor Portal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('VENDOR')
@Controller('vendor')
export class VendorPortalController {
  constructor(
    private readonly account: VendorAccountService,
    private readonly vehicles: VendorVehiclesService,
    private readonly priceList: PriceListService,
  ) {}

  // ── Profile & password ──
  @Get('profile')
  profile(@GetUser('sub') userId: string) {
    return this.account.portalProfile(userId);
  }

  @Put('profile')
  updateProfile(@GetUser('sub') userId: string, @Body() dto: VendorUpdateProfileDto) {
    return this.account.portalUpdateProfile(userId, dto);
  }

  @Post('change-password')
  changePassword(@GetUser('sub') userId: string, @Body() dto: VendorChangePasswordDto) {
    return this.account.portalChangePassword(userId, dto);
  }

  // ── Brands & vehicles ──
  @Get('brands')
  brands(@GetUser('sub') userId: string) {
    return this.vehicles.portalMeta(userId);
  }

  @Get('vehicles')
  listVehicles(@GetUser('sub') userId: string) {
    return this.vehicles.listVehicles(userId);
  }

  @Get('vehicles/template')
  @Header('Cache-Control', 'private, no-store')
  async template(@GetUser('sub') userId: string) {
    const buffer = await this.vehicles.bulkTemplate(userId);
    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="primedrive-vendor-vehicle-template.xlsx"',
    });
  }

  @Post('vehicles/import/validate')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: MAX_VENDOR_EXCEL_BYTES, files: 1 } }))
  bulkValidate(@GetUser('sub') userId: string, @UploadedFile() file: Express.Multer.File) {
    return this.vehicles.bulkValidate(userId, file);
  }

  @Post('vehicles/import/commit')
  bulkCommit(@GetUser('sub') userId: string, @Body() dto: BulkCommitDto) {
    return this.vehicles.bulkCommit(userId, dto.rows);
  }

  // ── Portal: the same auto-fill the Master Admin gets ─────────────────────
  //
  // These call the very functions behind /admin/configurator/*-lookup, so a
  // vendor sees the same variants, colours, photographs and specifications an
  // admin does. A lookup only reads reference data, and every one is limited
  // to the makes enabled on the vendor account, so it tells a vendor nothing
  // about makes they do not sell.

  /** Reject a make the vendor is not approved for, so lookups cannot roam. */
  private async assertMakeAllowed(userId: string, make: string) {
    const vendor = await this.vehicles.requireVendor(userId);
    const brands = await this.vehicles.brandsForVendor(vendor.id);
    const wanted = make.trim().toLowerCase();
    if (!brands.some((brand) => brand.name.trim().toLowerCase() === wanted)) {
      throw new ForbiddenException('That make is not enabled for your vendor account.');
    }
  }

  @Get('lookup/variants')
  async variantLookup(@GetUser('sub') userId: string, @Query('make') make = '', @Query('model') model = '') {
    await this.assertMakeAllowed(userId, make);
    try { return await lookupVariants(make, model); }
    catch { return { variants: [], message: 'Variant lookup is temporarily unavailable. Type the variant yourself.' }; }
  }

  @Get('lookup/photos')
  async photoLookup(
    @GetUser('sub') userId: string,
    @Query('make') make = '',
    @Query('model') model = '',
    @Query('year') year = '',
  ) {
    await this.assertMakeAllowed(userId, make);
    try { return await discoverManufacturerPhotos(make, model, Number(year)); }
    catch { return { colours: [], message: 'Photo lookup is temporarily unavailable. Upload your own photographs.' }; }
  }

  @Get('lookup/details')
  async detailsLookup(
    @GetUser('sub') userId: string,
    @Query('make') make = '',
    @Query('model') model = '',
    @Query('year') year = '',
    @Query('variant') variant = '',
  ) {
    await this.assertMakeAllowed(userId, make);
    try { return await lookupVehicleDetails(make, model, Number(year), variant); }
    catch { return { specifications: {}, features: [], message: 'Specification lookup is temporarily unavailable. Enter specs yourself.' }; }
  }

  // ── Portal: dealer price list ────────────────────────────────────────────
  //
  // The same 22-column sheet the Master Admin uses, and the same importer.
  // Two things differ for a vendor: rows are limited to the makes enabled on
  // their account, and vehicles are never synced, so an upload here cannot
  // create or publish a car on the website. Listings still go through the
  // vendor vehicle flow and Master Admin approval.

  @Get('price-list/template')
  @Header('Cache-Control', 'private, no-store')
  async priceListTemplate() {
    const buffer = await this.priceList.template();
    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="primedrive-price-list-template.xlsx"',
    });
  }

  @Post('price-list/import')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: MAX_VENDOR_EXCEL_BYTES, files: 1 } }))
  async priceListImport(@GetUser('sub') userId: string, @UploadedFile() file: Express.Multer.File) {
    const vendor = await this.vehicles.requireVendor(userId);
    const brands = await this.vehicles.brandsForVendor(vendor.id);
    return this.priceList.import(file, { syncVehicles: false, allowedMakes: brands.map((brand) => brand.name) }, userId);
  }

  @Post('vehicles')
  createVehicle(@GetUser('sub') userId: string, @Body() dto: CreateVendorVehicleDto) {
    return this.vehicles.createVehicle(userId, dto);
  }

  @Get('vehicles/:id')
  getVehicle(@GetUser('sub') userId: string, @Param('id') id: string) {
    return this.vehicles.getVehicle(userId, id);
  }

  @Put('vehicles/:id')
  updateVehicle(@GetUser('sub') userId: string, @Param('id') id: string, @Body() dto: UpdateVendorVehicleDto) {
    return this.vehicles.updateVehicle(userId, id, dto);
  }

  @Delete('vehicles/:id')
  deleteVehicle(@GetUser('sub') userId: string, @Param('id') id: string) {
    return this.vehicles.deleteVehicle(userId, id);
  }

  @Post('vehicles/:id/images')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 8, { storage: memoryStorage(), limits: { fileSize: MAX_VENDOR_IMAGE_BYTES } }))
  uploadImages(
    @GetUser('sub') userId: string,
    @Param('id') id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.vehicles.uploadImages(userId, id, files);
  }

  @Delete('vehicles/:id/images/:imageId')
  deleteImage(
    @GetUser('sub') userId: string,
    @Param('id') id: string,
    @Param('imageId') imageId: string,
  ) {
    return this.vehicles.deleteImage(userId, id, imageId);
  }
}
