import { Controller, Post, Body, Get, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiBody } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto, UserProfileDto } from './dto/auth-response.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
    description: 'Creates a new account, hashes the password, assigns the default `user` role, and returns a JWT access token.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({ status: 201, description: 'Account created — JWT returned.', type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error — missing or malformed fields.' })
  @ApiResponse({ status: 409, description: 'Conflict — email, username, or phone number already in use.' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login and get access token',
    description: 'Validates credentials and returns a JWT Bearer token valid for 7 days.',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: 'Login successful — JWT returned.', type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error — missing or malformed fields.' })
  @ApiResponse({ status: 401, description: 'Unauthorized — invalid credentials or account disabled.' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current user profile',
    description: 'Returns the authenticated user decoded from the Bearer token. Requires a valid JWT in the Authorization header.',
  })
  @ApiResponse({ status: 200, description: 'Profile returned.', type: UserProfileDto })
  @ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token.' })
  getProfile(@Request() req: any) {
    return req.user;
  }
}
