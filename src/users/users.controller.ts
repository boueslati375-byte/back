import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, Request, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CloudinaryService } from '../common/cloudinary.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get own profile with follower/following counts' })
  getMe(@Request() req: any) {
    return this.usersService.getMyProfile(req.user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update own profile (fullName, bio, avatarUrl)' })
  updateMe(@Request() req: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateMyProfile(req.user.id, dto);
  }

  @Post('me/avatar')
  @ApiOperation({ summary: 'Upload own avatar' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
  }))
  async uploadAvatar(@Request() req: any, @UploadedFile() file: Express.Multer.File) {
    const avatarUrl = await this.cloudinaryService.upload(file.buffer, file.originalname, 'sociale/avatars');
    return this.usersService.updateMyProfile(req.user.id, { avatarUrl });
  }

  @Post('me/banner')
  @ApiOperation({ summary: 'Upload own cover/banner image' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
  }))
  async uploadBanner(@Request() req: any, @UploadedFile() file: Express.Multer.File) {
    const bannerUrl = await this.cloudinaryService.upload(file.buffer, file.originalname, 'sociale/banners');
    return this.usersService.updateMyProfile(req.user.id, { bannerUrl });
  }

  @Get('following-ids')
  @ApiOperation({ summary: 'Get IDs of users the current user follows' })
  followingIds(@Request() req: any) {
    return this.usersService.getFollowingIds(req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List all users except the current user' })
  findAll(@Request() req: any) {
    return this.usersService.findAll(req.user.id);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search users by username' })
  @ApiQuery({ name: 'q', required: true })
  search(@Query('q') q: string, @Request() req: any) {
    if (!q || q.trim().length < 1) return [];
    return this.usersService.search(q.trim(), req.user.id);
  }

  @Post(':id/follow')
  @ApiOperation({ summary: 'Follow or unfollow a user (toggle)' })
  follow(@Param('id') id: string, @Request() req: any) {
    return this.usersService.follow(req.user.id, id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get another user profile with follow status' })
  getUserProfile(@Param('id') id: string, @Request() req: any) {
    return this.usersService.getUserProfile(req.user.id, id);
  }
}
