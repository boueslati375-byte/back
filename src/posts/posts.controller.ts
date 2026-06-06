import {
  Controller, Get, Post, Delete, Body, Param, Query,
  Request, UseGuards, HttpCode, HttpStatus,
  UseInterceptors, UploadedFile,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CloudinaryService } from '../common/cloudinary.service';

@ApiTags('posts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get('upload/signature')
  getUploadSignature(
    @Query('resource_type') resourceType: string = 'image',
    @Query('folder') folder: string = 'sociale',
  ) {
    return this.cloudinaryService.generateSignature(folder, resourceType);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 100 * 1024 * 1024 },
  }))
  async uploadMedia(@UploadedFile() file: Express.Multer.File) {
    const url = await this.cloudinaryService.upload(file.buffer, file.originalname);
    return { url };
  }

  @Get('search')
  search(@Request() req: any, @Query('q') q: string, @Query('niche') niche?: string) {
    return this.postsService.search(q?.trim() ?? '', req.user.id, niche);
  }

  @Get()
  findAll(
    @Request() req: any,
    @Query('feedType') feedType?: string,
    @Query('niche') niche?: string,
    @Query('authorId') authorId?: string,
  ) {
    return this.postsService.findAll(req.user.id, feedType, niche, authorId);
  }

  @Post()
  create(@Request() req: any, @Body() dto: CreatePostDto) {
    return this.postsService.create(dto, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Request() req: any, @Param('id') id: string) {
    return this.postsService.remove(id, req.user.id);
  }

  @Post(':id/like')
  toggleLike(@Request() req: any, @Param('id') id: string) {
    return this.postsService.toggleLike(id, req.user.id);
  }

  @Get(':id/comments')
  getComments(@Param('id') id: string) {
    return this.postsService.getComments(id);
  }

  @Post(':id/comments')
  addComment(@Request() req: any, @Param('id') id: string, @Body() dto: CreateCommentDto) {
    return this.postsService.addComment(id, dto.content, req.user.id);
  }

  @Delete(':id/comments/:commentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeComment(@Request() req: any, @Param('commentId') commentId: string) {
    return this.postsService.removeComment(commentId, req.user.id);
  }
}
