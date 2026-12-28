import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Put,
  UseGuards,
  Module,
} from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { INVENTORY_ROLES } from '../../common/auth-roles';
import { LocationsService } from './locations.service';
import { AssignVehicleLocationsDto, SaveLocationDto } from './locations.dto';

@Controller('locations')
export class LocationsController {
  constructor(private readonly service: LocationsService) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  list() {
    return this.service.listPublic();
  }
  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @Header('Cache-Control', 'private, no-store')
  admin() {
    return this.service.listAdmin();
  }
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @Header('Cache-Control', 'private, no-store')
  create(@Body() dto: SaveLocationDto, @GetUser('sub') actor: string) {
    return this.service.save(dto, actor);
  }
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @Header('Cache-Control', 'private, no-store')
  update(
    @Param('id') id: string,
    @Body() dto: SaveLocationDto,
    @GetUser('sub') actor: string,
  ) {
    return this.service.save(dto, actor, id);
  }
  @Put('vehicles/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @Header('Cache-Control', 'private, no-store')
  assign(
    @Param('id') id: string,
    @Body() dto: AssignVehicleLocationsDto,
    @GetUser('sub') actor: string,
  ) {
    return this.service.assign(id, dto, actor);
  }
}
@Module({
  imports: [AuthModule],
  controllers: [LocationsController],
  providers: [LocationsService],
})
export class LocationsModule {}
