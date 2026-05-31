import { Injectable, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Server } from 'socket.io';
import { Meetup } from './entities/meetup.entity';
import { MeetupMember } from './entities/meetup-member.entity';
import { CreateMeetupDto } from './dto/create-meetup.dto';

const SEED_DATA = [
  { name: 'The Rooftop', emoji: '🍸', niche: 'Food & Drink', hasNew: true },
  { name: 'Studio 12', emoji: '🎵', niche: 'Music', hasNew: true },
  { name: 'Café Lumière', emoji: '☕', niche: 'Food & Drink', hasNew: false },
  { name: 'Gallery 9', emoji: '🎨', niche: 'Art', hasNew: true },
  { name: 'The Loft', emoji: '🔥', hasNew: false },
  { name: 'The Den', emoji: '🎭', niche: 'Film', hasNew: true },
];

@Injectable()
export class MeetupsService implements OnApplicationBootstrap {
  private server: Server | null = null;

  constructor(
    @InjectRepository(Meetup) private readonly meetupRepo: Repository<Meetup>,
    @InjectRepository(MeetupMember) private readonly memberRepo: Repository<MeetupMember>,
  ) {}

  setServer(server: Server): void {
    this.server = server;
  }

  async onApplicationBootstrap() {
    const count = await this.meetupRepo.count();
    if (count === 0) {
      await this.meetupRepo.save(SEED_DATA.map(d => this.meetupRepo.create(d)));
    }
  }

  async findAll(userId: string) {
    const meetups = await this.meetupRepo.find({ order: { createdAt: 'ASC' } });
    if (!meetups.length) return [];

    const meetupIds = meetups.map(m => m.id);

    const memberCounts = await this.memberRepo
      .createQueryBuilder('mm')
      .select('mm.meetupId', 'meetupId')
      .addSelect('COUNT(mm.id)', 'count')
      .where('mm.meetupId IN (:...meetupIds)', { meetupIds })
      .groupBy('mm.meetupId')
      .getRawMany();

    const countMap = new Map(memberCounts.map(r => [r.meetupId, parseInt(r.count)]));

    const joinedSet = new Set(
      (await this.memberRepo.find({ where: { userId }, select: ['meetupId'] }))
        .map(m => m.meetupId),
    );

    return meetups.map(m => ({
      id: m.id,
      name: m.name,
      emoji: m.emoji,
      niche: m.niche ?? null,
      hasNew: m.hasNew,
      membersCount: countMap.get(m.id) ?? 0,
      isJoined: joinedSet.has(m.id),
      createdAt: m.createdAt,
    }));
  }

  async create(dto: CreateMeetupDto): Promise<object> {
    const saved = await this.meetupRepo.save(this.meetupRepo.create(dto));
    return { ...saved, membersCount: 0, isJoined: false };
  }

  async toggleJoin(meetupId: string, userId: string): Promise<{ joined: boolean; membersCount: number }> {
    const meetup = await this.meetupRepo.findOne({ where: { id: meetupId } });
    if (!meetup) throw new NotFoundException('Meetup not found');

    const existing = await this.memberRepo.findOne({ where: { meetupId, userId } });
    if (existing) {
      await this.memberRepo.remove(existing);
    } else {
      await this.memberRepo.save(this.memberRepo.create({ meetupId, userId }));
    }

    const membersCount = await this.memberRepo.count({ where: { meetupId } });
    this.server?.emit('meetup_updated', { meetupId, membersCount });
    return { joined: !existing, membersCount };
  }

  async remove(id: string): Promise<void> {
    const meetup = await this.meetupRepo.findOne({ where: { id } });
    if (!meetup) throw new NotFoundException('Meetup not found');
    await this.meetupRepo.remove(meetup);
  }
}
