import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { XpsTVVideo } from './entities/xpstv-video.entity';

@Injectable()
export class XpsTVService {
  constructor(
    @InjectRepository(XpsTVVideo) private readonly videoRepo: Repository<XpsTVVideo>,
  ) {}

  async findAll(userId: string) {
    const videos = await this.videoRepo
      .createQueryBuilder('v')
      .leftJoinAndSelect('v.author', 'author')
      .orderBy('v.createdAt', 'DESC')
      .limit(50)
      .getMany();

    return videos.map(v => this.format(v));
  }

  async create(data: { videoUrl: string; thumbnailUrl?: string; title?: string }, userId: string) {
    const video = await this.videoRepo.save(
      this.videoRepo.create({ ...data, authorId: userId }),
    );
    const full = await this.videoRepo.findOne({ where: { id: video.id }, relations: ['author'] });
    return this.format(full!);
  }

  async toggleLike(videoId: string, userId: string) {
    const video = await this.videoRepo.findOne({ where: { id: videoId } });
    if (!video) throw new NotFoundException('Video not found');
    const newCount = video.likesCount + 1;
    await this.videoRepo.update(videoId, { likesCount: newCount });
    return { likesCount: newCount };
  }

  async remove(videoId: string, userId: string) {
    const video = await this.videoRepo.findOne({ where: { id: videoId, authorId: userId } });
    if (!video) throw new NotFoundException('Video not found');
    await this.videoRepo.remove(video);
  }

  private format(v: XpsTVVideo) {
    return {
      id: v.id,
      title: v.title ?? null,
      videoUrl: v.videoUrl,
      thumbnailUrl: v.thumbnailUrl ?? null,
      author: { id: v.author.id, username: v.author.username, avatarUrl: v.author.avatarUrl ?? null },
      likesCount: v.likesCount,
      createdAt: v.createdAt,
    };
  }
}
