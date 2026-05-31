import {
  Controller, Get, Post, Delete, Body, Param,
  Request, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { XpsTVService } from './xpstv.service';

@ApiTags('xpstv')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('xpstv')
export class XpsTVController {
  constructor(private readonly xpsTVService: XpsTVService) {}

  @Get()
  findAll(@Request() req: any) {
    return this.xpsTVService.findAll(req.user.id);
  }

  @Post()
  create(@Request() req: any, @Body() body: { videoUrl: string; thumbnailUrl?: string; title?: string }) {
    return this.xpsTVService.create(body, req.user.id);
  }

  @Post(':id/like')
  toggleLike(@Request() req: any, @Param('id') id: string) {
    return this.xpsTVService.toggleLike(id, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Request() req: any, @Param('id') id: string) {
    return this.xpsTVService.remove(id, req.user.id);
  }
}
