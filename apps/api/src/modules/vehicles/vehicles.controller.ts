import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { INVENTORY_ROLES } from '../../common/auth-roles';
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { SearchVehiclesDto } from './dto/search-vehicles.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { DeleteVehiclesDto } from './dto/delete-vehicles.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Vehicles')
@Controller('vehicles')
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Get()
  @ApiOperation({ summary: 'Search and list vehicles with filters' })
  search(@Query() dto: SearchVehiclesDto) {
    return this.vehiclesService.search(dto);
  }

  @Get('featured')
  @ApiOperation({ summary: 'Get featured vehicles' })
  featured() {
    return this.vehiclesService.getFeatured();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all vehicles (admin)' })
  findAll() {
    return this.vehiclesService.findAll();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get vehicle by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.vehiclesService.findBySlug(slug);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new vehicle (admin)' })
  create(@Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a vehicle (admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a vehicle (admin)' })
  remove(@Param('id') id: string) {
    return this.vehiclesService.remove(id);
  }

  @Post('delete-many')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete multiple vehicles (admin)' })
  removeMany(@Body() dto: DeleteVehiclesDto) {
    return this.vehiclesService.removeMany(dto.ids);
  }
}
