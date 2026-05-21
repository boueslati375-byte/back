import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateConversationDto {
  @ApiProperty({ description: 'UUID of the other participant' })
  @IsUUID()
  participantId: string;
}
