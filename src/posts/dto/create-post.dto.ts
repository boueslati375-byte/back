import { IsString, IsOptional, MaxLength, IsEnum, IsUUID } from 'class-validator';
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
  videoUrl?: string;

  @IsOptional()
  @IsString()
  niche?: string;

  @IsOptional()
  @IsUUID()
  subNicheId?: string;

  @IsOptional()
  @IsEnum(FeedType)
  feedType?: FeedType;
}
