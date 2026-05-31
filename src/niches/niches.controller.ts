import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NichesService } from './niches.service';

@ApiTags('niches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('niches')
export class NichesController {
  constructor(private readonly nichesService: NichesService) {}

  @Get()
  findAll() {
    return this.nichesService.findAll();
  }
}
