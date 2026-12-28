import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Module,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { USER_READ_ROLES } from '../../common/auth-roles';
import { SiteBrandingService } from './site-branding.service';
import { SaveSiteBrandingDto } from './site-branding.dto';
@Controller('site-branding')
export class PublicSiteBrandingController {
  constructor(private readonly service: SiteBrandingService) {}
  @Get() @Header('Cache-Control', 'no-store') get() {
    return this.service.get();
  }
  @Get('icon') async icon(@Res() res: Response) {
    const bytes = await this.service.icon();
    res.set({
      'Content-Type': 'image/png',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.send(bytes);
  }
}
@Controller('site-branding')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...USER_READ_ROLES)
export class SiteBrandingController {
  constructor(private readonly service: SiteBrandingService) {}
  @Post() @HttpCode(200) @Header('Cache-Control', 'private, no-store') save(
    @Body() dto: SaveSiteBrandingDto,
    @GetUser('sub') actor: string,
  ) {
    return this.service.save(dto, actor);
  }
}
@Module({
  imports: [AuthModule],
  controllers: [PublicSiteBrandingController, SiteBrandingController],
  providers: [SiteBrandingService],
})
export class SiteBrandingModule {}
