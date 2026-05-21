import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CallType } from '../entities/call.entity';

export class InitiateCallDto {
  @ApiProperty()
  @IsUUID()
  calleeId: string;

  @ApiProperty({ enum: CallType })
  @IsEnum(CallType)
  callType: CallType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  conversationId?: string;
}
