import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateMeetupDto {
  @IsString()
  name: string;

  @IsString()
  emoji: string;

  @IsOptional()
  @IsBoolean()
  hasNew?: boolean;
}
