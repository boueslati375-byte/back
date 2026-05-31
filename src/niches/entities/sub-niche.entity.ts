import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Niche } from './niche.entity';

@Entity('sub_niches')
export class SubNiche {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ name: 'niche_id' })
  nicheId: string;

  @ManyToOne(() => Niche, n => n.subNiches, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'niche_id' })
  niche: Niche;

  @CreateDateColumn()
  createdAt: Date;
}
