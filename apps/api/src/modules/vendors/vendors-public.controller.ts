import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VendorAccountService } from './vendor-account.service';
import { RegisterVendorDto } from './dto/vendor.dto';

@ApiTags('Vendors — Public')
@Controller('vendors')
export class VendorsPublicController {
  constructor(private readonly accounts: VendorAccountService) {}

  @Post('register')
  register(@Body() dto: RegisterVendorDto) {
    return this.accounts.register(dto);
  }
}
