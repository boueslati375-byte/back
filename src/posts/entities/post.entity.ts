import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { SubNiche } from '../../niches/entities/sub-niche.entity';

export enum FeedType {
  ALLINONCE = 'allinonce',
  SIPS = 'sips',
  NEWS = 'news',
  HOT = 'hot',
}

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 500 })
  content: string;

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ nullable: true })
  videoUrl: string;

  @Column({ nullable: true })
  niche: string;

  @Column({ name: 'sub_niche_id', nullable: true, type: 'uuid' })
  subNicheId: string | null;

  @ManyToOne(() => SubNiche, { nullable: true, onDelete: 'SET NULL', eager: true })
  @JoinColumn({ name: 'sub_niche_id' })
  subNiche: SubNiche | null;

  @Column({ type: 'enum', enum: FeedType, default: FeedType.ALLINONCE })
  feedType: FeedType;

  @Column({ name: 'author_id' })
  authorId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author: User;

  @Column({ default: 0 })
  likesCount: number;

  @CreateDateColumn()
  createdAt: Date;
}
