import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { VendorAccountService } from './vendor-account.service';
import {
  VendorForgotPasswordDto,
  VendorLoginDto,
  VendorResetPasswordDto,
} from './dto/vendor.dto';

@ApiTags('Vendor Auth')
@Controller('vendor-auth')
export class VendorAuthController {
  constructor(private readonly accounts: VendorAccountService) {}

  @Post('login')
  login(@Body() dto: VendorLoginDto) {
    return this.accounts.login(dto);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: VendorForgotPasswordDto) {
    return this.accounts.forgotPassword(dto);
  }

  @Get('reset-password/validate')
  validateResetToken(@Query('token') token = '') {
    return this.accounts.validateResetToken(token);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: VendorResetPasswordDto) {
    return this.accounts.resetPassword(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENDOR')
  me(@GetUser('sub') userId: string) {
    return this.accounts.me(userId);
  }
}
