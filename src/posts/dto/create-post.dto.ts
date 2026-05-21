import { IsString, IsOptional, MaxLength, IsEnum } from 'class-validator';
import { FeedType } from '../entities/post.entity';

export class CreatePostDto {
  @IsString()
  @MaxLength(500)
  content: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  niche?: string;

  @IsOptional()
  @IsEnum(FeedType)
  feedType?: FeedType;
}
