import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role, RoleName } from './entities/role.entity';

@Injectable()
export class RolesService implements OnModuleInit {
  constructor(
    @InjectRepository(Role)
    private readonly rolesRepo: Repository<Role>,
  ) {}

  /**
   * Seeds every value of the RoleName enum into the `roles` table on startup.
   * Rows that already exist are skipped, so this is safe to run on every restart.
   */
  async onModuleInit() {
    for (const name of Object.values(RoleName)) {
      const exists = await this.rolesRepo.findOne({ where: { name } });
      if (!exists) await this.rolesRepo.save(this.rolesRepo.create({ name }));
    }
  }

  /** Returns the Role entity for the given name, or null if it doesn't exist. */
  findByName(name: RoleName): Promise<Role | null> {
    return this.rolesRepo.findOne({ where: { name } });
  }
}
