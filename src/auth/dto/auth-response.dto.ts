import { ApiProperty } from '@nestjs/swagger';

export class UserProfileDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'johndoe' })
  username: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;

  @ApiProperty({ example: '+21612345678' })
  phoneNumber: string;

  @ApiProperty({ example: ['user'], enum: ['admin', 'user', 'manager'], isArray: true })
  roles: string[];
}

export class AuthResponseDto {
  @ApiProperty({ description: 'JWT Bearer token — expires in 7 days', example: 'eyJhbGci...' })
  accessToken: string;

  @ApiProperty({ type: UserProfileDto })
  user: UserProfileDto;
}
