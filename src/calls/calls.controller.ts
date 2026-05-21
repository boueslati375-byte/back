import { Controller, Get, Post, Put, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CallsService } from './calls.service';
import { InitiateCallDto } from './dto/initiate-call.dto';

@ApiTags('Calls')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('calls')
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Get('history')
  @ApiOperation({ summary: 'Get call history' })
  history(@Request() req) {
    return this.callsService.getHistory(req.user.id);
  }

  @Post('initiate')
  @ApiOperation({ summary: 'Initiate a voice or video call' })
  initiate(@Request() req, @Body() dto: InitiateCallDto) {
    return this.callsService.initiateCall(req.user.id, dto);
  }

  @Put(':id/accept')
  @ApiOperation({ summary: 'Accept an incoming call' })
  accept(@Request() req, @Param('id') id: string) {
    return this.callsService.acceptCall(id, req.user.id);
  }

  @Put(':id/reject')
  @ApiOperation({ summary: 'Reject an incoming call' })
  reject(@Request() req, @Param('id') id: string) {
    return this.callsService.rejectCall(id, req.user.id);
  }

  @Put(':id/end')
  @ApiOperation({ summary: 'End an active call' })
  end(@Request() req, @Param('id') id: string) {
    return this.callsService.endCall(id, req.user.id);
  }
}
