import { DataSource } from 'typeorm';

const NICHES: { name: string; emoji: string; subNiches: string[] }[] = [
  {
    name: 'Music',
    emoji: '🎵',
    subNiches: ['Jazz', 'Hip-Hop', 'Rock', 'Classical', 'EDM', 'Pop'],
  },
  {
    name: 'Fashion',
    emoji: '👗',
    subNiches: ['Streetwear', 'Vintage', 'Luxury', 'Sneakers', 'Sustainable'],
  },
  {
    name: 'Art',
    emoji: '🎨',
    subNiches: ['Painting', 'Photography', 'Digital Art', 'Sculpture', 'Street Art'],
  },
  {
    name: 'Food & Drink',
    emoji: '☕',
    subNiches: ['Coffee', 'Cocktails', 'Wine', 'Street Food', 'Fine Dining', 'Vegan'],
  },
  {
    name: 'Sports',
    emoji: '⚽',
    subNiches: ['Basketball', 'Football', 'Tennis', 'Running', 'Yoga', 'Swimming'],
  },
  {
    name: 'Tech',
    emoji: '💻',
    subNiches: ['AI/ML', 'Web Dev', 'Gaming', 'Mobile', 'Blockchain', 'Open Source'],
  },
  {
    name: 'Film',
    emoji: '🎬',
    subNiches: ['Drama', 'Comedy', 'Horror', 'Sci-Fi', 'Documentary', 'Indie'],
  },
  {
    name: 'Dance',
    emoji: '💃',
    subNiches: ['Hip-Hop', 'Latin', 'Ballet', 'Breakdance', 'Contemporary', 'Salsa'],
  },
];

export async function seedNiches(ds: DataSource): Promise<void> {
  const nicheRepo = ds.getRepository('niches');
  const subNicheRepo = ds.getRepository('sub_niches');

  let inserted = 0;
  let skipped = 0;

  for (const data of NICHES) {
    let niche = await nicheRepo.findOne({ where: { name: data.name } });

    if (!niche) {
      niche = await nicheRepo.save({ name: data.name, emoji: data.emoji });
      console.log(`  ✓ niche: ${data.emoji} ${data.name}`);
      inserted++;
    } else {
      skipped++;
    }

    for (const snName of data.subNiches) {
      const exists = await subNicheRepo.findOne({ where: { nicheId: niche.id, name: snName } });
      if (!exists) {
        await subNicheRepo.save({ name: snName, nicheId: niche.id });
        console.log(`    ↳ sub-niche: ${snName}`);
      }
    }
  }

  console.log(`  niches: ${inserted} inserted, ${skipped} already existed`);
}
