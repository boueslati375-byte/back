import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { UsersService } from '../users/users.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation) private conversationRepo: Repository<Conversation>,
    @InjectRepository(Message) private messageRepo: Repository<Message>,
    private usersService: UsersService,
    private notificationsService: NotificationsService,
  ) {}

  async getOrCreateConversation(userId: string, dto: CreateConversationDto): Promise<Conversation> {
    const other = await this.usersService.findById(dto.participantId);
    if (!other) throw new NotFoundException('User not found');

    // find existing conversation between these two users
    const existing = await this.conversationRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'p1', 'p1.id = :userId', { userId })
      .innerJoin('c.participants', 'p2', 'p2.id = :otherId', { otherId: dto.participantId })
      .getOne();

    if (existing) return existing;

    const me = await this.usersService.findById(userId);
    if (!me) throw new NotFoundException('User not found');
    const conv = this.conversationRepo.create({ participants: [me, other] });
    return this.conversationRepo.save(conv) as Promise<Conversation>;
  }

  async getUserConversations(userId: string): Promise<Conversation[]> {
    const convs = await this.conversationRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'p', 'p.id = :userId', { userId })
      .leftJoinAndSelect('c.participants', 'participant')
      .orderBy('c.lastMessageAt', 'DESC', 'NULLS LAST')
      .addOrderBy('c.createdAt', 'DESC')
      .getMany();

    if (convs.length === 0) return convs;

    const convIds = convs.map((c) => c.id);
    const lastMessages = await this.messageRepo
      .createQueryBuilder('m')
      .where('m.conversationId IN (:...ids)', { ids: convIds })
      .andWhere('m.isDeleted = false')
      .orderBy('m.createdAt', 'DESC')
      .getMany();

    const lastMsgByConv = new Map<string, Message>();
    for (const msg of lastMessages) {
      if (!lastMsgByConv.has(msg.conversationId)) {
        lastMsgByConv.set(msg.conversationId, msg);
      }
    }

    return convs.map((c) => ({
      ...c,
      messages: lastMsgByConv.has(c.id) ? [lastMsgByConv.get(c.id)!] : [],
    }));
  }

  async getConversation(convId: string, userId: string): Promise<Conversation> {
    const conv = await this.conversationRepo.findOne({ where: { id: convId } });
    if (!conv) throw new NotFoundException('Conversation not found');
    const isMember = conv.participants.some((p) => p.id === userId);
    if (!isMember) throw new ForbiddenException('Not a participant');
    return conv;
  }

  async getMessages(convId: string, userId: string, page = 1, limit = 30): Promise<Message[]> {
    await this.getConversation(convId, userId);
    return this.messageRepo.find({
      where: { conversationId: convId, isDeleted: false },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async sendMessage(convId: string, senderId: string, dto: SendMessageDto): Promise<Message> {
    await this.getConversation(convId, senderId);
    const msg = this.messageRepo.create({
      conversationId: convId,
      senderId,
      content: dto.content,
      type: dto.type,
    });
    const saved = await this.messageRepo.save(msg);
    await this.conversationRepo.update(convId, { lastMessageAt: new Date() });
    const sent = await this.messageRepo.findOne({ where: { id: saved.id } });

    // Notify the other participant(s)
    const conv = await this.conversationRepo.findOne({ where: { id: convId } });
    if (conv) {
      for (const participant of conv.participants) {
        if (participant.id !== senderId) {
          this.notificationsService.create({
            userId: participant.id,
            type: NotificationType.MESSAGE,
            actorId: senderId,
            conversationId: convId,
          });
        }
      }
    }

    return sent!;
  }

  async markRead(convId: string, userId: string): Promise<void> {
    await this.getConversation(convId, userId);
    await this.messageRepo
      .createQueryBuilder()
      .update()
      .set({ isRead: true, readAt: new Date() })
      .where('conversationId = :convId AND senderId != :userId AND isRead = false', { convId, userId })
      .execute();
  }

  async deleteMessage(messageId: string, userId: string): Promise<void> {
    const msg = await this.messageRepo.findOne({ where: { id: messageId } });
    if (!msg) throw new NotFoundException('Message not found');
    if (msg.senderId !== userId) throw new ForbiddenException('Cannot delete this message');
    await this.messageRepo.update(messageId, { isDeleted: true });
  }
}
