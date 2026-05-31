import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Server } from 'socket.io';
import { Channel } from './entities/channel.entity';
import { ChannelMember, ChannelRole } from './entities/channel-member.entity';
import { ChannelMessage } from './entities/channel-message.entity';
import { CreateChannelDto } from './dto/create-channel.dto';
import { SendMessageDto } from '../chat/dto/send-message.dto';

@Injectable()
export class ChannelsService {
  private server: Server | null = null;

  constructor(
    @InjectRepository(Channel) private channelRepo: Repository<Channel>,
    @InjectRepository(ChannelMember) private memberRepo: Repository<ChannelMember>,
    @InjectRepository(ChannelMessage) private msgRepo: Repository<ChannelMessage>,
  ) {}

  setServer(server: Server): void {
    this.server = server;
  }

  async create(ownerId: string, dto: CreateChannelDto): Promise<Channel> {
    const channel = this.channelRepo.create({ ...dto, ownerId });
    const saved = await this.channelRepo.save(channel);
    await this.memberRepo.save(this.memberRepo.create({ channelId: saved.id, userId: ownerId, role: ChannelRole.OWNER }));
    const created = await this.channelRepo.findOne({ where: { id: saved.id } });
    return created!;
  }

  async listPublic(search?: string): Promise<Channel[]> {
    return this.channelRepo.find({
      where: search ? { isPublic: true, name: Like(`%${search}%`) } : { isPublic: true },
      order: { subscriberCount: 'DESC' },
    });
  }

  async getMyChannels(userId: string): Promise<Channel[]> {
    const memberships = await this.memberRepo.find({ where: { userId }, relations: ['channel'] });
    return memberships.map((m) => m.channel);
  }

  async getChannel(channelId: string): Promise<Channel> {
    const channel = await this.channelRepo.findOne({ where: { id: channelId }, relations: ['members'] });
    if (!channel) throw new NotFoundException('Channel not found');
    return channel;
  }

  async update(channelId: string, userId: string, dto: Partial<CreateChannelDto>): Promise<Channel> {
    await this.assertAdminOrOwner(channelId, userId);
    await this.channelRepo.update(channelId, { name: dto.name, description: dto.description, avatarUrl: dto.avatarUrl, isPublic: dto.isPublic });
    const updated = await this.channelRepo.findOne({ where: { id: channelId } });
    return updated!;
  }

  async deleteChannel(channelId: string, userId: string): Promise<void> {
    await this.assertOwner(channelId, userId);
    await this.channelRepo.delete(channelId);
  }

  async subscribe(channelId: string, userId: string): Promise<void> {
    const channel = await this.channelRepo.findOne({ where: { id: channelId } });
    if (!channel) throw new NotFoundException('Channel not found');
    const exists = await this.memberRepo.findOne({ where: { channelId, userId } });
    if (exists) throw new ConflictException('Already subscribed');
    await this.memberRepo.save(this.memberRepo.create({ channelId, userId, role: ChannelRole.SUBSCRIBER }));
    await this.channelRepo.increment({ id: channelId }, 'subscriberCount', 1);
  }

  async unsubscribe(channelId: string, userId: string): Promise<void> {
    const member = await this.memberRepo.findOne({ where: { channelId, userId } });
    if (!member) throw new NotFoundException('Subscription not found');
    if (member.role === ChannelRole.OWNER) throw new ForbiddenException('Owner cannot unsubscribe');
    await this.memberRepo.delete({ channelId, userId });
    await this.channelRepo.decrement({ id: channelId }, 'subscriberCount', 1);
  }

  async getMessages(channelId: string, page = 1, limit = 30): Promise<ChannelMessage[]> {
    const channel = await this.channelRepo.findOne({ where: { id: channelId } });
    if (!channel) throw new NotFoundException('Channel not found');
    return this.msgRepo.find({
      where: { channelId, isDeleted: false },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async postMessage(channelId: string, authorId: string, dto: SendMessageDto): Promise<ChannelMessage> {
    await this.assertAdminOrOwner(channelId, authorId);
    const msg = this.msgRepo.create({ channelId, authorId, content: dto.content, type: dto.type });
    const saved = await this.msgRepo.save(msg);
    await this.channelRepo.update(channelId, { lastMessageAt: new Date() });
    const posted = await this.msgRepo.findOne({ where: { id: saved.id } });
    this.server?.to(`channel:${channelId}`).emit('new_channel_message', { channelId, message: posted });
    return posted!;
  }

  async likeMessage(messageId: string): Promise<void> {
    await this.msgRepo.increment({ id: messageId }, 'likesCount', 1);
  }

  private async assertAdminOrOwner(channelId: string, userId: string): Promise<void> {
    const member = await this.memberRepo.findOne({ where: { channelId, userId } });
    if (!member) throw new ForbiddenException('Not a channel member');
    if (![ChannelRole.OWNER, ChannelRole.ADMIN].includes(member.role)) {
      throw new ForbiddenException('Admin or owner access required');
    }
  }

  private async assertOwner(channelId: string, userId: string): Promise<void> {
    const member = await this.memberRepo.findOne({ where: { channelId, userId } });
    if (!member || member.role !== ChannelRole.OWNER) throw new ForbiddenException('Owner access required');
  }
}
