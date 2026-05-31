import { DataSource } from 'typeorm';

const MEETUPS: {
  name: string;
  emoji: string;
  niche?: string;
  subNiche?: string;
  hasNew: boolean;
}[] = [
  { name: 'The Rooftop',   emoji: '🍸', niche: 'Food & Drink', subNiche: 'Cocktails',   hasNew: true  },
  { name: 'Studio 12',     emoji: '🎵', niche: 'Music',        subNiche: 'Jazz',         hasNew: true  },
  { name: 'Café Lumière',  emoji: '☕', niche: 'Food & Drink', subNiche: 'Coffee',       hasNew: false },
  { name: 'Gallery 9',     emoji: '🎨', niche: 'Art',          subNiche: 'Painting',     hasNew: true  },
  { name: 'The Loft',      emoji: '🔥',                                                  hasNew: false },
  { name: 'The Den',       emoji: '🎭', niche: 'Film',         subNiche: 'Indie',        hasNew: true  },
  { name: 'Hoop Dreams',   emoji: '🏀', niche: 'Sports',       subNiche: 'Basketball',   hasNew: true  },
  { name: 'Sunday League', emoji: '⚽', niche: 'Sports',       subNiche: 'Football',     hasNew: false },
  { name: 'Net Setters',   emoji: '🎾', niche: 'Sports',       subNiche: 'Tennis',       hasNew: false },
  { name: 'Morning Miles', emoji: '🏃', niche: 'Sports',       subNiche: 'Running',      hasNew: true  },
  { name: 'The Grid',      emoji: '💻', niche: 'Tech',         subNiche: 'Web Dev',      hasNew: false },
  { name: 'Neural Café',   emoji: '🤖', niche: 'Tech',         subNiche: 'AI/ML',        hasNew: true  },
  { name: 'Vinyl Nights',  emoji: '🎶', niche: 'Music',        subNiche: 'Hip-Hop',      hasNew: false },
  { name: 'The Frame',     emoji: '📷', niche: 'Art',          subNiche: 'Photography',  hasNew: true  },
];

export async function seedMeetups(ds: DataSource): Promise<void> {
  const meetupRepo = ds.getRepository('meetups');

  let inserted = 0;
  let skipped = 0;

  for (const data of MEETUPS) {
    const exists = await meetupRepo.findOne({ where: { name: data.name } });
    if (!exists) {
      await meetupRepo.save(data);
      console.log(`  ✓ meetup: ${data.emoji} ${data.name}${data.niche ? ` (${data.niche}${data.subNiche ? ' › ' + data.subNiche : ''})` : ''}`);
      inserted++;
    } else {
      skipped++;
    }
  }

  console.log(`  meetups: ${inserted} inserted, ${skipped} already existed`);
}
