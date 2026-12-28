import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { INVENTORY_ROLES } from '../../common/auth-roles';
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Header,
  HttpCode,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BrandsService } from './brands.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { SaveVehicleBrandSelectionDto } from './vehicle-brand-selection';

@ApiTags('brands')
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}
  @Get('vehicle-selection')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @Header('Cache-Control', 'private, no-store')
  selection() {
    return this.brandsService.vehicleSelection();
  }

  @Post('vehicle-selection')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @Header('Cache-Control', 'private, no-store')
  saveSelection(
    @Body() dto: SaveVehicleBrandSelectionDto,
    @GetUser('sub') actor: string,
  ) {
    return this.brandsService.saveVehicleSelection(dto, actor);
  }

  @Get()
  @ApiOperation({ summary: 'List all brands' })
  findAll() {
    return this.brandsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get brand by ID' })
  findOne(@Param('id') id: string) {
    return this.brandsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a brand (admin)' })
  create(@Body() dto: CreateBrandDto) {
    return this.brandsService.create(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a brand (admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateBrandDto) {
    return this.brandsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a brand (admin)' })
  remove(@Param('id') id: string) {
    return this.brandsService.remove(id);
  }

  @Post(':brandId/models')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a model to a brand (admin)' })
  createModel(@Param('brandId') brandId: string, @Body() dto: CreateModelDto) {
    return this.brandsService.createModel(brandId, dto);
  }

  @Delete('models/:modelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...INVENTORY_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a model (admin)' })
  removeModel(@Param('modelId') modelId: string) {
    return this.brandsService.removeModel(modelId);
  }
}
