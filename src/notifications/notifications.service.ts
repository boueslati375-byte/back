import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Server } from 'socket.io';
import { Notification, NotificationType } from './entities/notification.entity';

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  actorId: string;
  postId?: string;
  conversationId?: string;
}

@Injectable()
export class NotificationsService {
  private server: Server | null = null;

  constructor(
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
  ) {}

  setServer(server: Server) {
    this.server = server;
  }

  async create(data: CreateNotificationData): Promise<void> {
    // Don't notify yourself
    if (data.userId === data.actorId) return;

    const notif = await this.notifRepo.save(
      this.notifRepo.create({
        userId: data.userId,
        type: data.type,
        actorId: data.actorId,
        postId: data.postId ?? null,
        conversationId: data.conversationId ?? null,
      }),
    );

    const full = await this.notifRepo.findOne({ where: { id: notif.id } });
    this.server?.to(`user:${data.userId}`).emit('notification', full);
  }

  async findForUser(userId: string): Promise<Notification[]> {
    return this.notifRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async markRead(notifId: string, userId: string): Promise<void> {
    await this.notifRepo.update({ id: notifId, userId }, { isRead: true });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.notifRepo.update({ userId, isRead: false }, { isRead: true });
  }

  async unreadCount(userId: string): Promise<number> {
    return this.notifRepo.count({ where: { userId, isRead: false } });
  }
}
