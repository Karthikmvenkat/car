import { BadRequestException, Controller, Get, Header, Param, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { buildExportWorkbook, exportFilename, ExportColumn } from '../../common/xlsx-export';

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'INVENTORY_MANAGER'];

/** A list the admin can take away as a spreadsheet. */
type ExportDef = {
  sheet: string;
  load: (prisma: PrismaService) => Promise<any[]>;
  columns: ExportColumn<any>[];
};

const money = (value: unknown) => (typeof value === 'number' ? value : Number(value ?? 0) || 0);
const joinNames = (items: { name?: string }[] | undefined) => (items ?? []).map((i) => i.name).filter(Boolean).join(', ');

/**
 * Exports for the admin lists. Each one names its own columns, so a
 * spreadsheet reads the way the list on screen does rather than exposing
 * database internals. Nothing here writes: an export is a read of what the
 * admin can already see, which is why it needs no extra permission beyond
 * the one that shows them the list.
 *
 * Password hashes, tokens and other secrets are never columns, however much
 * of the row the query happens to load.
 */
const EXPORTS: Record<string, ExportDef> = {
  vendors: {
    sheet: 'Vendors',
    load: (p) => p.vendor.findMany({ orderBy: { createdAt: 'desc' }, include: { brands: { include: { brand: true } }, _count: { select: { vehicles: true } } } }),
    columns: [
      { header: 'Registration ID', value: (r) => r.registrationId },
      { header: 'Business Name', value: (r) => r.businessName, width: 28 },
      { header: 'Contact Person', value: (r) => r.contactPerson, width: 22 },
      { header: 'Email', value: (r) => r.email, width: 28 },
      { header: 'Mobile', value: (r) => r.mobile },
      { header: 'GST Number', value: (r) => r.gstNumber, width: 20 },
      { header: 'Address', value: (r) => r.address, width: 34 },
      { header: 'City', value: (r) => r.city },
      { header: 'State', value: (r) => r.state },
      { header: 'Pincode', value: (r) => r.pincode },
      { header: 'Status', value: (r) => r.status },
      { header: 'Enabled Brands', value: (r) => (r.brands ?? []).map((b: any) => b.brand?.name).filter(Boolean).join(', '), width: 30 },
      { header: 'Vehicles Listed', value: (r) => r._count?.vehicles ?? 0 },
      { header: 'Applied On', value: (r) => r.createdAt },
      { header: 'Reviewed On', value: (r) => r.reviewedAt },
      { header: 'Internal Remarks', value: (r) => r.internalRemarks, width: 34 },
    ],
  },

  'vendor-vehicles': {
    sheet: 'Vendor Vehicles',
    load: (p) => p.vehicle.findMany({ where: { vendorId: { not: null } }, orderBy: { vendorSubmittedAt: 'desc' }, include: { brand: true, model: true, vendor: true } }),
    columns: [
      { header: 'Vendor', value: (r) => r.vendor?.businessName, width: 26 },
      { header: 'Make', value: (r) => r.brand?.name },
      { header: 'Model', value: (r) => r.model?.name },
      { header: 'Variant', value: (r) => r.variant, width: 22 },
      { header: 'Year', value: (r) => r.year },
      { header: 'Registration Number', value: (r) => r.registrationNumber, width: 20 },
      { header: 'Fuel', value: (r) => r.fuelType },
      { header: 'Transmission', value: (r) => r.transmission },
      { header: 'Colour', value: (r) => r.exteriorColor },
      { header: 'Price (INR)', value: (r) => money(r.price), width: 14 },
      { header: 'Approval Status', value: (r) => r.vendorApprovalStatus },
      { header: 'Published', value: (r) => (r.publicationStatus === 'PUBLISHED' ? 'Yes' : 'No') },
      { header: 'Submitted On', value: (r) => r.vendorSubmittedAt },
      { header: 'Review Note', value: (r) => r.vendorReviewNote, width: 34 },
    ],
  },

  vehicles: {
    sheet: 'Vehicles',
    load: (p) => p.vehicle.findMany({ orderBy: { createdAt: 'desc' }, include: { brand: true, model: true, vendor: true, _count: { select: { images: true, colours: true } } } }),
    columns: [
      { header: 'Make', value: (r) => r.brand?.name },
      { header: 'Model', value: (r) => r.model?.name },
      { header: 'Variant', value: (r) => r.variant, width: 22 },
      { header: 'Year', value: (r) => r.year },
      { header: 'Body Style', value: (r) => r.bodyStyle },
      { header: 'Fuel', value: (r) => r.fuelType },
      { header: 'Transmission', value: (r) => r.transmission },
      { header: 'Colour', value: (r) => r.exteriorColor },
      { header: 'Price (INR)', value: (r) => money(r.price), width: 14 },
      { header: 'Condition', value: (r) => r.condition },
      { header: 'Status', value: (r) => r.status },
      { header: 'Publication', value: (r) => r.publicationStatus },
      { header: 'Source', value: (r) => (r.vendor ? `Vendor: ${r.vendor.businessName}` : 'Master Admin'), width: 26 },
      { header: 'Photos', value: (r) => r._count?.images ?? 0 },
      { header: 'Colours', value: (r) => r._count?.colours ?? 0 },
      { header: 'Slug', value: (r) => r.slug, width: 30 },
      { header: 'Created On', value: (r) => r.createdAt },
    ],
  },

  customers: {
    sheet: 'Customers',
    load: (p) => p.user.findMany({ where: { role: 'CUSTOMER' }, orderBy: { createdAt: 'desc' }, include: { _count: { select: { favorites: true } } } }),
    columns: [
      { header: 'Name', value: (r) => [r.firstName, r.lastName].filter(Boolean).join(' ') || r.name, width: 24 },
      { header: 'Email', value: (r) => r.email, width: 30 },
      { header: 'Phone', value: (r) => r.phone },
      { header: 'Saved Cars', value: (r) => r._count?.favorites ?? 0 },
      { header: 'Registered On', value: (r) => r.createdAt },
    ],
  },

  users: {
    sheet: 'Users',
    load: (p) => p.user.findMany({ orderBy: { createdAt: 'desc' } }),
    columns: [
      { header: 'Name', value: (r) => [r.firstName, r.lastName].filter(Boolean).join(' ') || r.name, width: 24 },
      { header: 'Email', value: (r) => r.email, width: 30 },
      { header: 'Phone', value: (r) => r.phone },
      { header: 'Role', value: (r) => r.role },
      { header: 'Created On', value: (r) => r.createdAt },
    ],
  },

  enquiries: {
    sheet: 'Enquiries',
    load: (p) => p.enquiry.findMany({ orderBy: { createdAt: 'desc' }, include: { vehicle: { include: { brand: true, model: true } } } }),
    columns: [
      { header: 'Name', value: (r) => r.name, width: 24 },
      { header: 'Email', value: (r) => r.email, width: 28 },
      { header: 'Phone', value: (r) => r.phone },
      { header: 'Vehicle', value: (r) => (r.vehicle ? `${r.vehicle.brand?.name ?? ''} ${r.vehicle.model?.name ?? ''}`.trim() : ''), width: 26 },
      { header: 'Status', value: (r) => r.status },
      { header: 'Message', value: (r) => r.message, width: 40 },
      { header: 'Received On', value: (r) => r.createdAt },
    ],
  },

  bookings: {
    sheet: 'Test Drive Bookings',
    load: (p) => p.testDriveBooking.findMany({ orderBy: { createdAt: 'desc' }, include: { vehicle: { include: { brand: true, model: true } } } }),
    columns: [
      { header: 'Name', value: (r) => r.name, width: 24 },
      { header: 'Email', value: (r) => r.email, width: 28 },
      { header: 'Phone', value: (r) => r.phone },
      { header: 'Vehicle', value: (r) => (r.vehicle ? `${r.vehicle.brand?.name ?? ''} ${r.vehicle.model?.name ?? ''}`.trim() : ''), width: 26 },
      { header: 'Preferred Date', value: (r) => r.preferredDate },
      { header: 'Status', value: (r) => r.status },
      { header: 'Booked On', value: (r) => r.createdAt },
    ],
  },

  quotations: {
    sheet: 'Quotation Requests',
    // The car is held as a snapshot taken when the quote was asked for, not
    // as a live relation, so the sheet shows the car as it was quoted.
    load: (p) => p.quotationRequest.findMany({ orderBy: { createdAt: 'desc' }, include: { revisions: { orderBy: { createdAt: 'desc' }, take: 1 } } }),
    columns: [
      { header: 'Reference', value: (r) => r.requestKey, width: 24 },
      { header: 'Email', value: (r) => r.email, width: 28 },
      { header: 'Phone', value: (r) => r.phone },
      { header: 'Vehicle', value: (r) => {
        const snap = (r.vehicleSnapshot ?? {}) as Record<string, any>;
        return [snap.make ?? snap.brand, snap.model, snap.variant].filter(Boolean).join(' ');
      }, width: 30 },
      { header: 'Registration State', value: (r) => r.registrationState, width: 18 },
      { header: 'Status', value: (r) => r.status },
      { header: 'Revisions', value: (r) => r.version },
      { header: 'Requested On', value: (r) => r.createdAt },
    ],
  },

  brands: {
    sheet: 'Brands',
    load: (p) => p.brand.findMany({ orderBy: { name: 'asc' }, include: { models: true, _count: { select: { vehicles: true } } } }),
    columns: [
      { header: 'Brand', value: (r) => r.name, width: 22 },
      { header: 'Active', value: (r) => (r.active === false ? 'No' : 'Yes') },
      { header: 'Models', value: (r) => joinNames(r.models), width: 44 },
      { header: 'Model Count', value: (r) => (r.models ?? []).length },
      { header: 'Vehicles', value: (r) => r._count?.vehicles ?? 0 },
    ],
  },

  testimonials: {
    sheet: 'Testimonials',
    load: (p) => p.testimonial.findMany({ orderBy: { createdAt: 'desc' } }),
    columns: [
      { header: 'Name', value: (r) => r.name, width: 24 },
      { header: 'Rating', value: (r) => r.rating },
      { header: 'Message', value: (r) => r.message ?? r.content, width: 48 },
      { header: 'Published', value: (r) => (r.published ? 'Yes' : 'No') },
      { header: 'Created On', value: (r) => r.createdAt },
    ],
  },

  faqs: {
    sheet: 'FAQs',
    load: (p) => p.fAQ.findMany({ orderBy: { createdAt: 'desc' } }),
    columns: [
      { header: 'Question', value: (r) => r.question, width: 44 },
      { header: 'Answer', value: (r) => r.answer, width: 60 },
      { header: 'Category', value: (r) => r.category },
      { header: 'Published', value: (r) => (r.published ? 'Yes' : 'No') },
    ],
  },

  'price-list': {
    sheet: 'Price List',
    load: (p) => p.priceListRow.findMany({ orderBy: [{ make: 'asc' }, { model: 'asc' }, { variant: 'asc' }] }),
    columns: [
      { header: 'Make', value: (r) => r.make },
      { header: 'Model', value: (r) => r.model },
      { header: 'Variant', value: (r) => r.variant, width: 24 },
      { header: 'Year', value: (r) => r.year },
      { header: 'Fuel', value: (r) => r.fuelType },
      { header: 'Transmission', value: (r) => r.transmission },
      { header: 'Colour', value: (r) => r.colour },
      { header: 'Registration', value: (r) => r.registration },
      { header: 'Stock', value: (r) => r.stock },
      { header: 'Ex-Showroom Price', value: (r) => money(r.exShowroom), width: 18 },
      { header: 'TCS 1%', value: (r) => money(r.tcs) },
      { header: 'Insurance 1+3', value: (r) => money(r.insurance1Plus3), width: 16 },
      { header: 'Insurance 3+3', value: (r) => money(r.insurance3Plus3), width: 16 },
      { header: 'Registration PY', value: (r) => money(r.registrationPy), width: 16 },
      { header: 'Registration BH', value: (r) => money(r.registrationBh), width: 16 },
      { header: 'Registration TN', value: (r) => money(r.registrationTn), width: 16 },
      { header: 'Temp Charges', value: (r) => money(r.tempCharges) },
      { header: 'FASTag', value: (r) => money(r.fastTag) },
      { header: 'Extended Warranty', value: (r) => money(r.extendedWarranty), width: 18 },
      { header: 'Accessories', value: (r) => money(r.accessories) },
      { header: 'Transport Charges', value: (r) => money(r.transportCharges), width: 18 },
      { header: 'Affidavit', value: (r) => money(r.affidavit) },
    ],
  },
};

@ApiTags('Admin — Exports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ADMIN_ROLES)
@Controller('admin/export')
export class AdminExportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':list')
  @Header('Cache-Control', 'private, no-store')
  async export(@Param('list') list: string) {
    const def = EXPORTS[list];
    if (!def) {
      throw new BadRequestException(`There is no export called "${list}". Available: ${Object.keys(EXPORTS).join(', ')}.`);
    }
    const rows = await def.load(this.prisma);
    const buffer = await buildExportWorkbook(def.sheet, def.columns, rows);
    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="${exportFilename(list)}"`,
    });
  }
}
