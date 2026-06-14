import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { Follow } from './entities/follow.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Looks up a user by email and explicitly selects the password column
   * (excluded by default via `select: false` on the entity).
   * Used only during login to verify credentials.
   */
  findByEmail(email: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.roles', 'roles')
      .where('user.email = :email', { email })
      .getOne();
  }

  /**
   * Looks up a user by primary key. The password is NOT selected.
   * Used by JwtStrategy to hydrate the request user after token validation.
   */
  findById(id: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  /**
   * Persists a new user.
   * Checks uniqueness of email, username, and phone number in a single query
   * before inserting to produce a clear conflict message instead of a raw DB error.
   * @throws ConflictException on duplicate email, username, or phone number.
   */
  findAll(excludeId: string): Promise<User[]> {
    return this.usersRepo
      .createQueryBuilder('user')
      .where('user.id != :excludeId', { excludeId })
      .andWhere('user.isActive = true')
      .select(['user.id', 'user.username'])
      .orderBy('user.username', 'ASC')
      .getMany();
  }

  search(query: string, excludeId: string): Promise<User[]> {
    return this.usersRepo
      .createQueryBuilder('user')
      .where('user.id != :excludeId', { excludeId })
      .andWhere('LOWER(user.username) LIKE LOWER(:q)', { q: `%${query}%` })
      .andWhere('user.isActive = true')
      .select(['user.id', 'user.username'])
      .limit(20)
      .getMany();
  }

  async getMyProfile(userId: string) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const [followerCount, followingCount] = await Promise.all([
      this.followRepo.count({ where: { followingId: userId } }),
      this.followRepo.count({ where: { followerId: userId } }),
    ]);
    return { id: user.id, username: user.username, fullName: user.fullName ?? null, bio: user.bio ?? null, avatarUrl: user.avatarUrl ?? null, bannerUrl: user.bannerUrl ?? null, followerCount, followingCount };
  }

  async updateMyProfile(userId: string, data: { fullName?: string; bio?: string; avatarUrl?: string; bannerUrl?: string }) {
    await this.usersRepo.update(userId, {
      ...(data.fullName !== undefined && { fullName: data.fullName }),
      ...(data.bio !== undefined && { bio: data.bio }),
      ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
      ...(data.bannerUrl !== undefined && { bannerUrl: data.bannerUrl }),
    });
    return this.getMyProfile(userId);
  }

  async getFollowingIds(userId: string): Promise<string[]> {
    const rows = await this.followRepo.find({ where: { followerId: userId }, select: ['followingId'] });
    return rows.map(r => r.followingId);
  }

  async follow(followerId: string, followingId: string): Promise<{ following: boolean }> {
    const existing = await this.followRepo.findOne({ where: { followerId, followingId } });
    if (existing) {
      await this.followRepo.remove(existing);
      return { following: false };
    }
    await this.followRepo.save(this.followRepo.create({ followerId, followingId }));
    this.notificationsService.create({
      userId: followingId,
      type: NotificationType.FOLLOW,
      actorId: followerId,
    });
    return { following: true };
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const existing = await this.followRepo.findOne({ where: { followerId, followingId } });
    return !!existing;
  }

  async getUserProfile(requesterId: string, targetId: string) {
    const user = await this.usersRepo.findOne({ where: { id: targetId } });
    if (!user) throw new NotFoundException('User not found');
    const [followerCount, followingCount, isFollowing] = await Promise.all([
      this.followRepo.count({ where: { followingId: targetId } }),
      this.followRepo.count({ where: { followerId: targetId } }),
      this.followRepo.findOne({ where: { followerId: requesterId, followingId: targetId } }),
    ]);
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName ?? null,
      bio: user.bio ?? null,
      avatarUrl: user.avatarUrl ?? null,
      followerCount,
      followingCount,
      isFollowing: !!isFollowing,
    };
  }

  async create(data: Partial<User>): Promise<User> {
    const existing = await this.usersRepo.findOne({
      where: [{ email: data.email }, { username: data.username }, { phoneNumber: data.phoneNumber }],
    });
    if (existing) {
      if (existing.email === data.email) throw new ConflictException('Email already in use');
      if (existing.username === data.username) throw new ConflictException('Username already taken');
      throw new ConflictException('Phone number already in use');
    }
    const user = this.usersRepo.create(data);
    return this.usersRepo.save(user);
  }
}
