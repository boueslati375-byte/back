import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from './entities/group.entity';
import { GroupMember, GroupRole } from './entities/group-member.entity';
import { GroupMessage } from './entities/group-message.entity';
import { UsersService } from '../users/users.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { SendMessageDto } from '../chat/dto/send-message.dto';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group) private groupRepo: Repository<Group>,
    @InjectRepository(GroupMember) private memberRepo: Repository<GroupMember>,
    @InjectRepository(GroupMessage) private msgRepo: Repository<GroupMessage>,
    private usersService: UsersService,
  ) {}

  async create(creatorId: string, dto: CreateGroupDto): Promise<Group> {
    const group = this.groupRepo.create({ ...dto, creatorId });
    const saved = await this.groupRepo.save(group);

    // add creator as admin
    await this.memberRepo.save(this.memberRepo.create({ groupId: saved.id, userId: creatorId, role: GroupRole.ADMIN }));

    // add initial members
    if (dto.memberIds?.length) {
      const members = dto.memberIds
        .filter((id) => id !== creatorId)
        .map((userId) => this.memberRepo.create({ groupId: saved.id, userId, role: GroupRole.MEMBER }));
      await this.memberRepo.save(members);
    }

    const created = await this.groupRepo.findOne({ where: { id: saved.id }, relations: ['members', 'members.user'] });
    return created!;
  }

  async getUserGroups(userId: string): Promise<Group[]> {
    const memberships = await this.memberRepo.find({ where: { userId }, relations: ['group', 'group.members', 'group.members.user'] });
    return memberships.map((m) => m.group);
  }

  async getGroup(groupId: string, userId: string): Promise<Group> {
    const group = await this.groupRepo.findOne({ where: { id: groupId }, relations: ['members', 'members.user'] });
    if (!group) throw new NotFoundException('Group not found');
    const isMember = group.members.some((m) => m.userId === userId);
    if (!isMember) throw new ForbiddenException('Not a group member');
    return group;
  }

  async update(groupId: string, userId: string, dto: Partial<CreateGroupDto>): Promise<Group> {
    await this.assertAdmin(groupId, userId);
    await this.groupRepo.update(groupId, { name: dto.name, description: dto.description, avatarUrl: dto.avatarUrl });
    const updated = await this.groupRepo.findOne({ where: { id: groupId }, relations: ['members', 'members.user'] });
    return updated!;
  }

  async deleteGroup(groupId: string, userId: string): Promise<void> {
    await this.assertAdmin(groupId, userId);
    await this.groupRepo.delete(groupId);
  }

  async addMember(groupId: string, requesterId: string, dto: AddMemberDto): Promise<GroupMember> {
    await this.assertAdmin(groupId, requesterId);
    const exists = await this.memberRepo.findOne({ where: { groupId, userId: dto.userId } });
    if (exists) throw new ConflictException('User already a member');
    const user = await this.usersService.findById(dto.userId);
    if (!user) throw new NotFoundException('User not found');
    return this.memberRepo.save(this.memberRepo.create({ groupId, userId: dto.userId, role: GroupRole.MEMBER }));
  }

  async removeMember(groupId: string, requesterId: string, targetUserId: string): Promise<void> {
    const group = await this.groupRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');
    // admin can remove anyone; members can remove themselves
    if (requesterId !== targetUserId) await this.assertAdmin(groupId, requesterId);
    await this.memberRepo.delete({ groupId, userId: targetUserId });
  }

  async getMessages(groupId: string, userId: string, page = 1, limit = 30): Promise<GroupMessage[]> {
    await this.getGroup(groupId, userId);
    return this.msgRepo.find({
      where: { groupId, isDeleted: false },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async sendMessage(groupId: string, senderId: string, dto: SendMessageDto): Promise<GroupMessage> {
    await this.getGroup(groupId, senderId);
    const msg = this.msgRepo.create({ groupId, senderId, content: dto.content, type: dto.type });
    const saved = await this.msgRepo.save(msg);
    await this.groupRepo.update(groupId, { lastMessageAt: new Date() });
    const sent = await this.msgRepo.findOne({ where: { id: saved.id } });
    return sent!;
  }

  async deleteMessage(messageId: string, userId: string): Promise<void> {
    const msg = await this.msgRepo.findOne({ where: { id: messageId } });
    if (!msg) throw new NotFoundException('Message not found');
    if (msg.senderId !== userId) {
      await this.assertAdmin(msg.groupId, userId);
    }
    await this.msgRepo.update(messageId, { isDeleted: true });
  }

  private async assertAdmin(groupId: string, userId: string): Promise<void> {
    const member = await this.memberRepo.findOne({ where: { groupId, userId } });
    if (!member) throw new ForbiddenException('Not a group member');
    if (member.role !== GroupRole.ADMIN) throw new ForbiddenException('Admin access required');
  }
}
