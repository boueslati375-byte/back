import {
  Controller, Get, Post, Delete, Body, Param, Query,
  UseGuards, Request, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('conversations')
  @ApiOperation({ summary: 'Get or create a 1-to-1 conversation' })
  getOrCreate(@Request() req, @Body() dto: CreateConversationDto) {
    return this.chatService.getOrCreateConversation(req.user.id, dto);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List my conversations' })
  list(@Request() req) {
    return this.chatService.getUserConversations(req.user.id);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Get messages in a conversation (paginated)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getMessages(
    @Request() req,
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
  ) {
    return this.chatService.getMessages(id, req.user.id, page, limit);
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send a message (REST fallback — prefer WebSocket)' })
  send(@Request() req, @Param('id') id: string, @Body() dto: SendMessageDto) {
    return this.chatService.sendMessage(id, req.user.id, dto);
  }

  @Post('conversations/:id/read')
  @ApiOperation({ summary: 'Mark all messages in conversation as read' })
  markRead(@Request() req, @Param('id') id: string) {
    return this.chatService.markRead(id, req.user.id);
  }

  @Delete('messages/:id')
  @ApiOperation({ summary: 'Delete a message (soft delete)' })
  deleteMessage(@Request() req, @Param('id') id: string) {
    return this.chatService.deleteMessage(id, req.user.id);
  }
}
