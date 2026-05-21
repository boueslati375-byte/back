import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List all users except the current user' })
  findAll(@Request() req: any) {
    return this.usersService.findAll(req.user.id);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search users by username' })
  @ApiQuery({ name: 'q', required: true, description: 'Username substring to search' })
  search(@Query('q') q: string, @Request() req: any) {
    if (!q || q.trim().length < 1) return [];
    return this.usersService.search(q.trim(), req.user.id);
  }
}
