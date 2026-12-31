import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { VENDOR_MANAGER_ROLES, VENDOR_VERIFIER_ROLES } from './vendor.constants';
import { VendorAccountService } from './vendor-account.service';
import { VendorVerificationService } from './vendor-verification.service';
import {
  AdminVendorVehicleUpdateDto,
  ApproveVendorDto,
  AssignVendorBrandsDto,
  RejectVendorDto,
  RequestVendorInfoDto,
  VendorRemarksDto,
  VendorStatusDto,
  VendorVehicleNoteDto,
  VendorVehicleReasonDto,
} from './dto/vendor.dto';

@ApiTags('Admin — Vendor Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class VendorAdminController {
  constructor(
    private readonly accounts: VendorAccountService,
    private readonly verification: VendorVerificationService,
  ) {}

  // ── Vendor management (Master Admin) ──
  @Get('vendors')
  @Roles(...VENDOR_MANAGER_ROLES)
  listVendors(@Query('status') status?: string, @Query('search') search?: string) {
    return this.accounts.adminList(status, search);
  }

  @Get('vendors/:id')
  @Roles(...VENDOR_MANAGER_ROLES)
  vendorDetail(@Param('id') id: string) {
    return this.accounts.adminDetail(id);
  }

  @Delete('vendors/:id')
  @Roles(...VENDOR_MANAGER_ROLES)
  removeVendor(@Param('id') id: string, @GetUser('sub') userId: string) {
    return this.accounts.remove(id, userId);
  }

  @Put('vendors/:id/status')
  @Roles(...VENDOR_MANAGER_ROLES)
  setStatus(@Param('id') id: string, @Body() dto: VendorStatusDto, @GetUser('sub') actorId: string) {
    return this.accounts.adminSetStatus(id, dto.status, actorId);
  }

  @Put('vendors/:id/remarks')
  @Roles(...VENDOR_MANAGER_ROLES)
  remarks(@Param('id') id: string, @Body() dto: VendorRemarksDto, @GetUser('sub') actorId: string) {
    return this.accounts.adminRemarks(id, dto.internalRemarks, actorId);
  }

  @Post('vendors/:id/request-info')
  @Roles(...VENDOR_MANAGER_ROLES)
  requestInfo(@Param('id') id: string, @Body() dto: RequestVendorInfoDto, @GetUser('sub') actorId: string) {
    return this.accounts.adminRequestInfo(id, dto.note, actorId);
  }

  @Put('vendors/:id/brands')
  @Roles(...VENDOR_MANAGER_ROLES)
  assignBrands(@Param('id') id: string, @Body() dto: AssignVendorBrandsDto, @GetUser('sub') actorId: string) {
    return this.accounts.adminAssignBrands(id, dto.brandIds, actorId);
  }

  @Post('vendors/:id/approve')
  @Roles(...VENDOR_MANAGER_ROLES)
  approve(@Param('id') id: string, @Body() dto: ApproveVendorDto, @GetUser('sub') actorId: string) {
    return this.accounts.adminApprove(id, dto, actorId);
  }

  @Post('vendors/:id/reject')
  @Roles(...VENDOR_MANAGER_ROLES)
  reject(@Param('id') id: string, @Body() dto: RejectVendorDto, @GetUser('sub') actorId: string) {
    return this.accounts.adminReject(id, dto, actorId);
  }

  @Post('vendors/:id/reset-password')
  @Roles(...VENDOR_MANAGER_ROLES)
  resetPassword(@Param('id') id: string, @GetUser('sub') actorId: string) {
    return this.accounts.adminResetPassword(id, actorId);
  }

  // ── Vendor vehicle verification ──
  @Get('vendor-vehicles')
  @Roles(...VENDOR_VERIFIER_ROLES)
  listVehicles(@Query('status') status?: string, @Query('search') search?: string) {
    return this.verification.list(status, search);
  }

  @Get('vendor-vehicles/:id')
  @Roles(...VENDOR_VERIFIER_ROLES)
  vehicleDetail(@Param('id') id: string) {
    return this.verification.detail(id);
  }

  @Put('vendor-vehicles/:id')
  @Roles(...VENDOR_VERIFIER_ROLES)
  updateVehicle(
    @Param('id') id: string,
    @Body() dto: AdminVendorVehicleUpdateDto,
    @GetUser('sub') actorId: string,
  ) {
    return this.verification.update(id, dto, actorId);
  }

  @Post('vendor-vehicles/:id/under-review')
  @Roles(...VENDOR_VERIFIER_ROLES)
  markUnderReview(@Param('id') id: string, @GetUser('sub') actorId: string) {
    return this.verification.markUnderReview(id, actorId);
  }

  @Post('vendor-vehicles/:id/approve')
  @Roles(...VENDOR_VERIFIER_ROLES)
  approveVehicle(@Param('id') id: string, @Body() dto: VendorVehicleNoteDto, @GetUser('sub') actorId: string) {
    return this.verification.approve(id, actorId, dto.note);
  }

  @Post('vendor-vehicles/:id/reject')
  @Roles(...VENDOR_VERIFIER_ROLES)
  rejectVehicle(@Param('id') id: string, @Body() dto: VendorVehicleReasonDto, @GetUser('sub') actorId: string) {
    return this.verification.reject(id, actorId, dto.reason);
  }

  @Post('vendor-vehicles/:id/request-correction')
  @Roles(...VENDOR_VERIFIER_ROLES)
  requestCorrection(@Param('id') id: string, @Body() dto: VendorVehicleReasonDto, @GetUser('sub') actorId: string) {
    return this.verification.requestCorrection(id, actorId, dto.reason);
  }
}
