import {
  Controller, Get, Post, Delete, Body, Param, Query,
  UseGuards, Request, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MeetupsService } from './meetups.service';
import { CreateMeetupDto } from './dto/create-meetup.dto';

@ApiTags('meetups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('meetups')
export class MeetupsController {
  constructor(private readonly meetupsService: MeetupsService) {}

  @Get()
  findAll(@Request() req: any, @Query('niche') niche?: string, @Query('search') search?: string) {
    return this.meetupsService.findAll(req.user.id, niche, search);
  }

  @Post()
  create(@Body() dto: CreateMeetupDto) {
    return this.meetupsService.create(dto);
  }

  @Post(':id/join')
  toggleJoin(@Param('id') id: string, @Request() req: any) {
    return this.meetupsService.toggleJoin(id, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.meetupsService.remove(id);
  }
}
