import {
  Controller, Get, Post, Put, Delete, Body, Param,
  Query, UseGuards, Request, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChannelsService } from './channels.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { SendMessageDto } from '../chat/dto/send-message.dto';

@ApiTags('Channels')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a channel' })
  create(@Request() req, @Body() dto: CreateChannelDto) {
    return this.channelsService.create(req.user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List public channels (optional search)' })
  @ApiQuery({ name: 'search', required: false })
  list(@Query('search') search?: string) {
    return this.channelsService.listPublic(search);
  }

  @Get('my')
  @ApiOperation({ summary: 'List channels I subscribed to or own' })
  my(@Request() req) {
    return this.channelsService.getMyChannels(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get channel details' })
  get(@Param('id') id: string) {
    return this.channelsService.getChannel(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update channel (admin/owner only)' })
  update(@Request() req, @Param('id') id: string, @Body() dto: CreateChannelDto) {
    return this.channelsService.update(id, req.user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete channel (owner only)' })
  remove(@Request() req, @Param('id') id: string) {
    return this.channelsService.deleteChannel(id, req.user.id);
  }

  @Post(':id/subscribe')
  @ApiOperation({ summary: 'Subscribe to a channel' })
  subscribe(@Request() req, @Param('id') id: string) {
    return this.channelsService.subscribe(id, req.user.id);
  }

  @Delete(':id/subscribe')
  @ApiOperation({ summary: 'Unsubscribe from a channel' })
  unsubscribe(@Request() req, @Param('id') id: string) {
    return this.channelsService.unsubscribe(id, req.user.id);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get channel posts (paginated)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getMessages(
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
  ) {
    return this.channelsService.getMessages(id, page, limit);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Post to channel (admin/owner only)' })
  postMessage(@Request() req, @Param('id') id: string, @Body() dto: SendMessageDto) {
    return this.channelsService.postMessage(id, req.user.id, dto);
  }

  @Post('messages/:msgId/like')
  @ApiOperation({ summary: 'Like a channel message' })
  likeMessage(@Param('msgId') msgId: string) {
    return this.channelsService.likeMessage(msgId);
  }
}
