import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('meetups')
export class Meetup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  emoji: string;

  @Column({ default: false })
  hasNew: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
