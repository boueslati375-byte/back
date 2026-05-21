import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  /**
   * Looks up a user by email and explicitly selects the password column
   * (excluded by default via `select: false` on the entity).
   * Used only during login to verify credentials.
   */
  findByEmail(email: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.roles', 'roles')
      .where('user.email = :email', { email })
      .getOne();
  }

  /**
   * Looks up a user by primary key. The password is NOT selected.
   * Used by JwtStrategy to hydrate the request user after token validation.
   */
  findById(id: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  /**
   * Persists a new user.
   * Checks uniqueness of email, username, and phone number in a single query
   * before inserting to produce a clear conflict message instead of a raw DB error.
   * @throws ConflictException on duplicate email, username, or phone number.
   */
  findAll(excludeId: string): Promise<User[]> {
    return this.usersRepo
      .createQueryBuilder('user')
      .where('user.id != :excludeId', { excludeId })
      .andWhere('user.isActive = true')
      .select(['user.id', 'user.username'])
      .orderBy('user.username', 'ASC')
      .getMany();
  }

  search(query: string, excludeId: string): Promise<User[]> {
    return this.usersRepo
      .createQueryBuilder('user')
      .where('user.id != :excludeId', { excludeId })
      .andWhere('LOWER(user.username) LIKE LOWER(:q)', { q: `%${query}%` })
      .andWhere('user.isActive = true')
      .select(['user.id', 'user.username'])
      .limit(20)
      .getMany();
  }

  async create(data: Partial<User>): Promise<User> {
    const existing = await this.usersRepo.findOne({
      where: [{ email: data.email }, { username: data.username }, { phoneNumber: data.phoneNumber }],
    });
    if (existing) {
      if (existing.email === data.email) throw new ConflictException('Email already in use');
      if (existing.username === data.username) throw new ConflictException('Username already taken');
      throw new ConflictException('Phone number already in use');
    }
    const user = this.usersRepo.create(data);
    return this.usersRepo.save(user);
  }
}
