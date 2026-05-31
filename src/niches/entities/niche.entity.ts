import {
  Entity, PrimaryGeneratedColumn, Column,
  OneToMany, CreateDateColumn,
} from 'typeorm';
import { SubNiche } from './sub-niche.entity';

@Entity('niches')
export class Niche {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  emoji: string;

  @OneToMany(() => SubNiche, sn => sn.niche, { cascade: true, eager: true })
  subNiches: SubNiche[];

  @CreateDateColumn()
  createdAt: Date;
}
