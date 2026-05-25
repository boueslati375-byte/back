import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, Unique,
} from 'typeorm';

@Entity('meetup_members')
@Unique(['meetupId', 'userId'])
export class MeetupMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  meetupId: string;

  @Column()
  userId: string;

  @CreateDateColumn()
  joinedAt: Date;
}
