import {
  Controller, Get, Post, Put, Delete, Body, Param,
  Query, UseGuards, Request, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { SendMessageDto } from '../chat/dto/send-message.dto';

@ApiTags('Groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a group' })
  create(@Request() req, @Body() dto: CreateGroupDto) {
    return this.groupsService.create(req.user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my groups' })
  list(@Request() req) {
    return this.groupsService.getUserGroups(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get group details + members' })
  get(@Request() req, @Param('id') id: string) {
    return this.groupsService.getGroup(id, req.user.id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update group (admin only)' })
  update(@Request() req, @Param('id') id: string, @Body() dto: CreateGroupDto) {
    return this.groupsService.update(id, req.user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete group (admin only)' })
  remove(@Request() req, @Param('id') id: string) {
    return this.groupsService.deleteGroup(id, req.user.id);
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Add a member (admin only)' })
  addMember(@Request() req, @Param('id') id: string, @Body() dto: AddMemberDto) {
    return this.groupsService.addMember(id, req.user.id, dto);
  }

  @Delete(':id/members/:userId')
  @ApiOperation({ summary: 'Remove a member (admin or self)' })
  removeMember(@Request() req, @Param('id') id: string, @Param('userId') userId: string) {
    return this.groupsService.removeMember(id, req.user.id, userId);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get group messages (paginated)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getMessages(
    @Request() req,
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
  ) {
    return this.groupsService.getMessages(id, req.user.id, page, limit);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Send a group message (REST fallback)' })
  sendMessage(@Request() req, @Param('id') id: string, @Body() dto: SendMessageDto) {
    return this.groupsService.sendMessage(id, req.user.id, dto);
  }

  @Delete(':id/messages/:msgId')
  @ApiOperation({ summary: 'Delete a group message' })
  deleteMessage(@Request() req, @Param('msgId') msgId: string) {
    return this.groupsService.deleteMessage(msgId, req.user.id);
  }
}
