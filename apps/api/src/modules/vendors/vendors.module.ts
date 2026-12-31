import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ConfiguratorModule } from '../configurator/configurator.module';
import { StorageService } from '../configurator/storage/storage.service';
import { VendorsPublicController } from './vendors-public.controller';
import { VendorAuthController } from './vendor-auth.controller';
import { VendorPortalController } from './vendor-portal.controller';
import { VendorAdminController } from './vendor-admin.controller';
import { VendorAccountService } from './vendor-account.service';
import { VendorVehiclesService } from './vendor-vehicles.service';
import { VendorVerificationService } from './vendor-verification.service';
import { VendorMailService } from './vendor-mail.service';

@Module({
  imports: [AuthModule, ConfiguratorModule],
  controllers: [
    VendorsPublicController,
    VendorAuthController,
    VendorPortalController,
    VendorAdminController,
  ],
  providers: [
    VendorAccountService,
    VendorVehiclesService,
    VendorVerificationService,
    VendorMailService,
    StorageService,
  ],
})
export class VendorsModule {}
