# X-Coffee API

NestJS REST API with PostgreSQL, JWT authentication, and role-based access control.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | NestJS 11 |
| Database | PostgreSQL + TypeORM |
| Auth | JWT (passport-jwt) + bcrypt |
| Validation | class-validator / class-transformer |
| Docs | Swagger / OpenAPI at `/api/docs` |

## Prerequisites

- Node.js 18+
- PostgreSQL 14+

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create the database
psql -U postgres -c "CREATE DATABASE xcoffee;"

# 3. Configure environment (edit values as needed)
# Edit .env directly

# 4. Start in development mode (hot-reload)
npm run start:dev
```

The server starts at **http://localhost:3000** and Swagger UI is at **http://localhost:3000/api/docs**.

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USERNAME` | `postgres` | Database user |
| `DB_PASSWORD` | `postgres` | Database password |
| `DB_NAME` | `xcoffee` | Database name |
| `JWT_SECRET` | *(change this!)* | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `PORT` | `3000` | HTTP port |

> **Production:** always replace `JWT_SECRET` with a long random string and set `synchronize: false` in the TypeORM config (use migrations instead).

## Database schema

```
users
  id           UUID  PK
  username     VARCHAR  UNIQUE
  email        VARCHAR  UNIQUE
  phone_number VARCHAR  UNIQUE
  password     VARCHAR  (bcrypt hash, never returned in responses)
  is_active    BOOLEAN  DEFAULT true
  created_at   TIMESTAMP
  updated_at   TIMESTAMP

roles
  id   SERIAL  PK
  name ENUM('admin','user','manager')  UNIQUE

user_roles  (join table)
  user_id  UUID  → users.id
  role_id  INT   → roles.id
```

Roles are seeded automatically on startup. New users are assigned the `user` role by default.

## API endpoints

### Auth — `/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Create account, returns JWT |
| `POST` | `/auth/login` | Public | Sign in, returns JWT |
| `GET` | `/auth/profile` | Bearer | Returns current user profile |

#### Register `POST /auth/register`

```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "phoneNumber": "+21612345678",
  "password": "StrongPass1!"
}
```

#### Login `POST /auth/login`

```json
{
  "email": "john@example.com",
  "password": "StrongPass1!"
}
```

#### Response (both register and login)

```json
{
  "accessToken": "eyJhbGci...",
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "john@example.com",
    "phoneNumber": "+21612345678",
    "roles": ["user"]
  }
}
```

## Securing your own routes

```typescript
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard }   from '../auth/guards/roles.guard';
import { Roles }        from '../auth/decorators/roles.decorator';
import { RoleName }     from '../roles/entities/role.entity';

// Require a valid JWT only
@UseGuards(JwtAuthGuard)
@Get('me')
getMe(@Request() req) { return req.user; }

// Require a specific role (always pair with JwtAuthGuard)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Get('admin-only')
adminOnly() { return 'admin area'; }
```

## Project structure

```
src/
  auth/
    decorators/   @Roles() decorator
    dto/          LoginDto, RegisterDto, AuthResponseDto
    guards/       JwtAuthGuard, RolesGuard
    strategies/   JwtStrategy (passport-jwt)
    auth.controller.ts
    auth.module.ts
    auth.service.ts
  users/
    entities/     User entity
    users.module.ts
    users.service.ts
  roles/
    entities/     Role entity + RoleName enum
    roles.module.ts
    roles.service.ts  (seeds roles on startup)
  app.module.ts   Root module — TypeORM + ConfigModule
  main.ts         Bootstrap — CORS, ValidationPipe, Swagger
```

## Scripts

```bash
npm run start:dev    # development with hot-reload
npm run build        # compile TypeScript
npm run start:prod   # run compiled output
npm run lint         # ESLint
npm run test         # unit tests
npm run test:e2e     # end-to-end tests
```
# back
