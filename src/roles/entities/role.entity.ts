import { Entity, PrimaryGeneratedColumn, Column, ManyToMany } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum RoleName {
  ADMIN = 'admin',
  USER = 'user',
  MANAGER = 'manager',
}

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: RoleName, unique: true })
  name: RoleName;

  @ManyToMany(() => User, (user) => user.roles)
  users: User[];
}
