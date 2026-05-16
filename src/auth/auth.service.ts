import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RolesService } from '../roles/roles.service';
import { RoleName } from '../roles/entities/role.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Creates a new user account.
   * Hashes the password with bcrypt (12 rounds), assigns the default `user` role,
   * persists the record, then issues a JWT.
   * @throws ConflictException if email, username, or phone number is already taken.
   */
  async register(dto: RegisterDto) {
    const hashed = await bcrypt.hash(dto.password, 12);
    const userRole = await this.rolesService.findByName(RoleName.USER);
    const user = await this.usersService.create({
      username: dto.username,
      email: dto.email,
      phoneNumber: dto.phoneNumber,
      password: hashed,
      roles: userRole ? [userRole] : [],
    });
    return this.issueToken(user);
  }

  /**
   * Validates credentials and issues a JWT.
   * Uses a constant-time bcrypt comparison to prevent timing attacks.
   * @throws UnauthorizedException if the email is not found, the password is wrong,
   *   or the account has been deactivated.
   */
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');
    if (!user.isActive) throw new UnauthorizedException('Account is disabled');
    return this.issueToken(user);
  }

  /**
   * Signs a JWT containing the user's id, email, username, and roles.
   * The password is never included in the token payload.
   */
  private issueToken(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
      roles: (user.roles ?? []).map((r: any) => r.name),
    };
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phoneNumber: user.phoneNumber,
        roles: (user.roles ?? []).map((r: any) => r.name),
      },
    };
  }
}
