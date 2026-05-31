/**
 * Standalone seed runner.
 * Run with:  npm run seed
 *
 * Idempotent — safe to run multiple times, skips existing rows.
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { join } from 'path';
import { seedNiches } from './niche.seed';
import { seedMeetups } from './meetup.seed';

dotenv.config();

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432'),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'coffe',
  synchronize: false,
  entities: [join(__dirname, '../../**/*.entity.{ts,js}')],
});

async function run() {
  await ds.initialize();
  console.log('Connected to database\n');

  console.log('Seeding niches & sub-niches...');
  await seedNiches(ds);

  console.log('\nSeeding meetups...');
  await seedMeetups(ds);

  await ds.destroy();
  console.log('\nDone.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
