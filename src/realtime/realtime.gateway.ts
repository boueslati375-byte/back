import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect, ConnectedSocket,
  MessageBody, WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { ChatService } from '../chat/chat.service';
import { GroupsService } from '../groups/groups.service';
import { ChannelsService } from '../channels/channels.service';
import { CallsService } from '../calls/calls.service';
import { CallStatus } from '../calls/entities/call.entity';
import { SendMessageDto } from '../chat/dto/send-message.dto';
import { CallType } from '../calls/entities/call.entity';

// in-memory presence map: userId -> socketId[]
const presenceMap = new Map<string, Set<string>>();

@WebSocketGateway({
  cors: { origin: '*', credentials: false },
  namespace: '/',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    private chatService: ChatService,
    private groupsService: GroupsService,
    private channelsService: ChannelsService,
    private callsService: CallsService,
  ) {}

  // ─── Connection lifecycle ────────────────────────────────────────────────────

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers?.authorization as string)?.replace('Bearer ', '');

      if (!token) throw new Error('No token');
      const payload = this.jwtService.verify(token);
      const user = await this.usersService.findById(payload.sub);
      if (!user) throw new Error('User not found');

      client.data.user = user;
      client.join(`user:${user.id}`);

      // track presence
      if (!presenceMap.has(user.id)) presenceMap.set(user.id, new Set());
      presenceMap.get(user.id)!.add(client.id);

      // broadcast online status
      this.server.emit('presence_update', { userId: user.id, online: true });
    } catch {
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const user = client.data?.user;
    if (!user) return;

    const sockets = presenceMap.get(user.id);
    if (sockets) {
      sockets.delete(client.id);
      if (sockets.size === 0) {
        presenceMap.delete(user.id);
        this.server.emit('presence_update', { userId: user.id, online: false, lastSeen: new Date() });
      }
    }
  }

  // ─── Presence ────────────────────────────────────────────────────────────────

  @SubscribeMessage('get_online_users')
  handleGetOnlineUsers() {
    return { onlineUserIds: Array.from(presenceMap.keys()) };
  }

  // ─── Direct Messages ─────────────────────────────────────────────────────────

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.user.id;
    try {
      await this.chatService.getConversation(data.conversationId, userId);
      client.join(`conv:${data.conversationId}`);
      return { success: true };
    } catch {
      throw new WsException('Cannot join conversation');
    }
  }

  @SubscribeMessage('leave_conversation')
  handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.leave(`conv:${data.conversationId}`);
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string } & SendMessageDto,
  ) {
    const userId = client.data.user.id;
    const { conversationId, ...dto } = data;
    const message = await this.chatService.sendMessage(conversationId, userId, dto);

    this.server.to(`conv:${conversationId}`).emit('new_message', { conversationId, message });
    return message;
  }

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.user.id;
    await this.chatService.markRead(data.conversationId, userId);
    this.server.to(`conv:${data.conversationId}`).emit('messages_read', {
      conversationId: data.conversationId,
      readBy: userId,
    });
  }

  @SubscribeMessage('typing_start')
  handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId?: string; groupId?: string },
  ) {
    const user = client.data.user;
    const room = data.conversationId ? `conv:${data.conversationId}` : `group:${data.groupId}`;
    client.to(room).emit('typing', { userId: user.id, username: user.username, typing: true });
  }

  @SubscribeMessage('typing_stop')
  handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId?: string; groupId?: string },
  ) {
    const user = client.data.user;
    const room = data.conversationId ? `conv:${data.conversationId}` : `group:${data.groupId}`;
    client.to(room).emit('typing', { userId: user.id, username: user.username, typing: false });
  }

  // ─── Groups ──────────────────────────────────────────────────────────────────

  @SubscribeMessage('join_group')
  async handleJoinGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { groupId: string },
  ) {
    const userId = client.data.user.id;
    try {
      await this.groupsService.getGroup(data.groupId, userId);
      client.join(`group:${data.groupId}`);
      return { success: true };
    } catch {
      throw new WsException('Cannot join group');
    }
  }

  @SubscribeMessage('send_group_message')
  async handleSendGroupMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { groupId: string } & SendMessageDto,
  ) {
    const userId = client.data.user.id;
    const { groupId, ...dto } = data;
    const message = await this.groupsService.sendMessage(groupId, userId, dto);

    this.server.to(`group:${groupId}`).emit('new_group_message', { groupId, message });
    return message;
  }

  // ─── Channels ────────────────────────────────────────────────────────────────

  @SubscribeMessage('subscribe_channel')
  async handleSubscribeChannel(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string },
  ) {
    client.join(`channel:${data.channelId}`);
    return { success: true };
  }

  // ─── Call Signaling (WebRTC) ─────────────────────────────────────────────────

  @SubscribeMessage('call_initiate')
  async handleCallInitiate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { calleeId: string; callType: CallType; conversationId?: string },
  ) {
    const caller = client.data.user;
    const call = await this.callsService.initiateCall(caller.id, {
      calleeId: data.calleeId,
      callType: data.callType,
      conversationId: data.conversationId,
    });

    // notify callee
    this.server.to(`user:${data.calleeId}`).emit('call_incoming', {
      call,
      caller: { id: caller.id, username: caller.username },
    });

    return call;
  }

  @SubscribeMessage('call_accept')
  async handleCallAccept(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string },
  ) {
    const userId = client.data.user.id;
    const call = await this.callsService.acceptCall(data.callId, userId);

    // notify caller
    this.server.to(`user:${call.callerId}`).emit('call_accepted', { call });
    // join both to a call room
    client.join(`call:${call.id}`);
    this.server.to(`user:${call.callerId}`).emit('call_join_room', { callId: call.id });

    return call;
  }

  @SubscribeMessage('call_reject')
  async handleCallReject(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string },
  ) {
    const userId = client.data.user.id;
    const call = await this.callsService.rejectCall(data.callId, userId);
    this.server.to(`user:${call.callerId}`).emit('call_rejected', { call });
    return call;
  }

  @SubscribeMessage('call_end')
  async handleCallEnd(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string },
  ) {
    const userId = client.data.user.id;
    const call = await this.callsService.endCall(data.callId, userId);
    this.server.to(`call:${call.id}`).emit('call_ended', { call });
    this.server.to(`user:${call.callerId}`).emit('call_ended', { call });
    this.server.to(`user:${call.calleeId}`).emit('call_ended', { call });
    return call;
  }

  // WebRTC signaling relay
  @SubscribeMessage('webrtc_offer')
  handleWebRtcOffer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string; targetUserId: string; sdp: RTCSessionDescriptionInit },
  ) {
    this.server.to(`user:${data.targetUserId}`).emit('webrtc_offer', {
      callId: data.callId,
      sdp: data.sdp,
      fromUserId: client.data.user.id,
    });
  }

  @SubscribeMessage('webrtc_answer')
  handleWebRtcAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string; targetUserId: string; sdp: RTCSessionDescriptionInit },
  ) {
    this.server.to(`user:${data.targetUserId}`).emit('webrtc_answer', {
      callId: data.callId,
      sdp: data.sdp,
      fromUserId: client.data.user.id,
    });
  }

  @SubscribeMessage('webrtc_ice_candidate')
  handleIceCandidate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { callId: string; targetUserId: string; candidate: RTCIceCandidateInit },
  ) {
    this.server.to(`user:${data.targetUserId}`).emit('webrtc_ice_candidate', {
      callId: data.callId,
      candidate: data.candidate,
      fromUserId: client.data.user.id,
    });
  }
}
