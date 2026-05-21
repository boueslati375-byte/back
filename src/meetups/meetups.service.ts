import { Injectable, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Meetup } from './entities/meetup.entity';
import { CreateMeetupDto } from './dto/create-meetup.dto';

const SEED_DATA = [
  { name: 'The Rooftop', emoji: '🍸', hasNew: true },
  { name: 'Studio 12', emoji: '🎵', hasNew: true },
  { name: 'Café Lumière', emoji: '☕', hasNew: false },
  { name: 'Gallery 9', emoji: '🎨', hasNew: true },
  { name: 'The Loft', emoji: '🔥', hasNew: false },
  { name: 'The Den', emoji: '🎭', hasNew: true },
];

@Injectable()
export class MeetupsService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Meetup) private readonly meetupRepo: Repository<Meetup>,
  ) {}

  async onApplicationBootstrap() {
    const count = await this.meetupRepo.count();
    if (count === 0) {
      await this.meetupRepo.save(SEED_DATA.map(d => this.meetupRepo.create(d)));
    }
  }

  findAll(): Promise<Meetup[]> {
    return this.meetupRepo.find({ order: { createdAt: 'ASC' } });
  }

  create(dto: CreateMeetupDto): Promise<Meetup> {
    return this.meetupRepo.save(this.meetupRepo.create(dto));
  }

  async remove(id: string): Promise<void> {
    const meetup = await this.meetupRepo.findOne({ where: { id } });
    if (!meetup) throw new NotFoundException('Meetup not found');
    await this.meetupRepo.remove(meetup);
  }
}
