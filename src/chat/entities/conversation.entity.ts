import {
  Entity, PrimaryGeneratedColumn, ManyToMany, JoinTable,
  OneToMany, CreateDateColumn, Column,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Message } from './message.entity';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToMany(() => User, { eager: true })
  @JoinTable({ name: 'conversation_participants' })
  participants: User[];

  @OneToMany(() => Message, (m) => m.conversation)
  messages: Message[];

  @Column({ nullable: true })
  lastMessageAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
