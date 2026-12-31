import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { VendorAccountService } from './vendor-account.service';
import { RegisterVendorDto } from './dto/vendor.dto';

@ApiTags('Vendors — Public')
@Controller('vendors')
export class VendorsPublicController {
  constructor(private readonly accounts: VendorAccountService) {}

  @Get('my-application')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  myApplication(@GetUser('sub') userId: string) {
    return this.accounts.myApplication(userId);
  }

  @Post('register')
  @UseGuards(OptionalJwtAuthGuard)
  register(@Body() dto: RegisterVendorDto, @GetUser('sub') applicantId?: string) {
    return this.accounts.register(dto, applicantId);
  }
}
