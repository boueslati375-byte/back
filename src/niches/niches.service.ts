import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Niche } from './entities/niche.entity';
import { SubNiche } from './entities/sub-niche.entity';

const SEED: { name: string; emoji: string; subNiches: string[] }[] = [
  { name: 'Music', emoji: '🎵', subNiches: ['Jazz', 'Hip-Hop', 'Rock', 'Classical', 'EDM', 'Pop'] },
  { name: 'Fashion', emoji: '👗', subNiches: ['Streetwear', 'Vintage', 'Luxury', 'Sneakers', 'Sustainable'] },
  { name: 'Art', emoji: '🎨', subNiches: ['Painting', 'Photography', 'Digital Art', 'Sculpture', 'Street Art'] },
  { name: 'Food & Drink', emoji: '☕', subNiches: ['Coffee', 'Cocktails', 'Wine', 'Street Food', 'Fine Dining', 'Vegan'] },
  { name: 'Sports', emoji: '⚽', subNiches: ['Basketball', 'Football', 'Tennis', 'Running', 'Yoga', 'Swimming'] },
  { name: 'Tech', emoji: '💻', subNiches: ['AI/ML', 'Web Dev', 'Gaming', 'Mobile', 'Blockchain', 'Open Source'] },
  { name: 'Film', emoji: '🎬', subNiches: ['Drama', 'Comedy', 'Horror', 'Sci-Fi', 'Documentary', 'Indie'] },
  { name: 'Dance', emoji: '💃', subNiches: ['Hip-Hop', 'Latin', 'Ballet', 'Breakdance', 'Contemporary', 'Salsa'] },
];

@Injectable()
export class NichesService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Niche) private readonly nicheRepo: Repository<Niche>,
    @InjectRepository(SubNiche) private readonly subNicheRepo: Repository<SubNiche>,
  ) {}

  async onApplicationBootstrap() {
    for (const seed of SEED) {
      let niche = await this.nicheRepo.findOne({ where: { name: seed.name } });
      if (!niche) {
        niche = await this.nicheRepo.save(this.nicheRepo.create({ name: seed.name, emoji: seed.emoji }));
      }
      for (const snName of seed.subNiches) {
        const exists = await this.subNicheRepo.findOne({ where: { nicheId: niche.id, name: snName } });
        if (!exists) {
          await this.subNicheRepo.save(this.subNicheRepo.create({ name: snName, nicheId: niche.id }));
        }
      }
    }
  }

  async findAll() {
    const niches = await this.nicheRepo.find({ order: { name: 'ASC' } });
    return niches.map(n => ({
      id: n.id,
      name: n.name,
      emoji: n.emoji,
      subNiches: (n.subNiches ?? []).map(s => ({ id: s.id, name: s.name })),
    }));
  }
}
