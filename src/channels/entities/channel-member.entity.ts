import {
  Entity, PrimaryGeneratedColumn, ManyToOne, Column,
  CreateDateColumn, JoinColumn, Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Channel } from './channel.entity';

export enum ChannelRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  SUBSCRIBER = 'subscriber',
}

@Entity('channel_members')
@Unique(['channelId', 'userId'])
export class ChannelMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Channel, (c) => c.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'channelId' })
  channel: Channel;

  @Column()
  channelId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({ type: 'enum', enum: ChannelRole, default: ChannelRole.SUBSCRIBER })
  role: ChannelRole;

  @CreateDateColumn()
  joinedAt: Date;
}
