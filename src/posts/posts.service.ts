import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post, FeedType } from './entities/post.entity';
import { Comment } from './entities/comment.entity';
import { Like } from './entities/like.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
    @InjectRepository(Comment) private readonly commentRepo: Repository<Comment>,
    @InjectRepository(Like) private readonly likeRepo: Repository<Like>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async search(query: string, userId: string, niche?: string) {
    const qb = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.subNiche', 'subNiche')
      .where('LOWER(post.content) LIKE LOWER(:q)', { q: `%${query}%` })
      .orderBy('post.createdAt', 'DESC')
      .limit(20);

    if (niche) qb.andWhere('post.niche = :niche', { niche });

    const posts = await qb.getMany();

    if (!posts.length) return [];

    const postIds = posts.map(p => p.id);
    const likedIds = new Set(
      (await this.likeRepo.find({ where: { userId }, select: ['postId'] })).map(l => l.postId),
    );
    const commentCounts = await this.commentRepo
      .createQueryBuilder('c')
      .select('c.postId', 'postId')
      .addSelect('COUNT(c.id)', 'count')
      .where('c.postId IN (:...postIds)', { postIds })
      .groupBy('c.postId')
      .getRawMany();
    const countMap = new Map(commentCounts.map(r => [r.postId, parseInt(r.count)]));

    return posts.map(post => ({
      id: post.id,
      content: post.content,
      imageUrl: post.imageUrl ?? null,
      videoUrl: post.videoUrl ?? null,
      niche: post.niche ?? null,
      subNiche: post.subNiche ? { id: post.subNiche.id, name: post.subNiche.name } : null,
      feedType: post.feedType,
      author: { id: post.author.id, username: post.author.username, avatarUrl: post.author.avatarUrl ?? null },
      likesCount: post.likesCount,
      commentsCount: countMap.get(post.id) ?? 0,
      liked: likedIds.has(post.id),
      createdAt: post.createdAt,
    }));
  }

  async findAll(userId: string, feedType?: string, niche?: string, authorId?: string) {
    const qb = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.subNiche', 'subNiche')
      .orderBy('post.createdAt', 'DESC');

    if (feedType) qb.andWhere('post.feedType = :feedType', { feedType });
    if (niche) qb.andWhere('post.niche = :niche', { niche });
    if (authorId) qb.andWhere('post.authorId = :authorId', { authorId });

    const posts = await qb.getMany();
    if (!posts.length) return [];

    const postIds = posts.map(p => p.id);

    const likedIds = new Set(
      (await this.likeRepo.find({ where: { userId }, select: ['postId'] }))
        .map(l => l.postId),
    );

    const commentCounts = await this.commentRepo
      .createQueryBuilder('c')
      .select('c.postId', 'postId')
      .addSelect('COUNT(c.id)', 'count')
      .where('c.postId IN (:...postIds)', { postIds })
      .groupBy('c.postId')
      .getRawMany();

    const countMap = new Map(commentCounts.map(r => [r.postId, parseInt(r.count)]));

    return posts.map(post => ({
      id: post.id,
      content: post.content,
      imageUrl: post.imageUrl ?? null,
      videoUrl: post.videoUrl ?? null,
      niche: post.niche ?? null,
      subNiche: post.subNiche ? { id: post.subNiche.id, name: post.subNiche.name } : null,
      feedType: post.feedType,
      author: { id: post.author.id, username: post.author.username, avatarUrl: post.author.avatarUrl ?? null },
      likesCount: post.likesCount,
      commentsCount: countMap.get(post.id) ?? 0,
      liked: likedIds.has(post.id),
      createdAt: post.createdAt,
    }));
  }

  async create(dto: CreatePostDto, userId: string) {
    const post = this.postRepo.create({
      content: dto.content,
      imageUrl: dto.imageUrl,
      videoUrl: dto.videoUrl,
      niche: dto.niche,
      subNicheId: dto.subNicheId ?? null,
      feedType: dto.feedType ?? FeedType.ALLINONCE,
      authorId: userId,
    });
    const saved = await this.postRepo.save(post);
    const full = await this.postRepo.findOne({ where: { id: saved.id }, relations: ['author', 'subNiche'] });
    return {
      id: full!.id,
      content: full!.content,
      imageUrl: full!.imageUrl ?? null,
      videoUrl: full!.videoUrl ?? null,
      niche: full!.niche ?? null,
      subNiche: full!.subNiche ? { id: full!.subNiche.id, name: full!.subNiche.name } : null,
      feedType: full!.feedType,
      author: { id: full!.author.id, username: full!.author.username, avatarUrl: full!.author.avatarUrl ?? null },
      likesCount: 0,
      commentsCount: 0,
      liked: false,
      createdAt: full!.createdAt,
    };
  }

  async remove(postId: string, userId: string) {
    const post = await this.postRepo.findOne({ where: { id: postId, authorId: userId } });
    if (!post) throw new NotFoundException('Post not found');
    await this.postRepo.remove(post);
  }

  async toggleLike(postId: string, userId: string) {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const existing = await this.likeRepo.findOne({ where: { postId, userId } });

    if (existing) {
      await this.likeRepo.remove(existing);
      const newCount = Math.max(0, post.likesCount - 1);
      await this.postRepo.update(postId, { likesCount: newCount });
      return { liked: false, likesCount: newCount };
    }

    await this.likeRepo.save(this.likeRepo.create({ postId, userId }));
    const newCount = post.likesCount + 1;
    await this.postRepo.update(postId, { likesCount: newCount });

    this.notificationsService.create({
      userId: post.authorId,
      type: NotificationType.LIKE,
      actorId: userId,
      postId,
    });

    return { liked: true, likesCount: newCount };
  }

  async getComments(postId: string) {
    const comments = await this.commentRepo.find({
      where: { postId },
      relations: ['author'],
      order: { createdAt: 'ASC' },
    });
    return comments.map(c => ({
      id: c.id,
      content: c.content,
      author: { id: c.author.id, username: c.author.username, avatarUrl: c.author.avatarUrl ?? null },
      createdAt: c.createdAt,
    }));
  }

  async addComment(postId: string, content: string, userId: string) {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const comment = this.commentRepo.create({ postId, content, authorId: userId });
    const saved = await this.commentRepo.save(comment);
    const full = await this.commentRepo.findOne({ where: { id: saved.id }, relations: ['author'] });

    this.notificationsService.create({
      userId: post.authorId,
      type: NotificationType.COMMENT,
      actorId: userId,
      postId,
    });

    return {
      id: full!.id,
      content: full!.content,
      author: { id: full!.author.id, username: full!.author.username },
      createdAt: full!.createdAt,
    };
  }

  async removeComment(commentId: string, userId: string) {
    const comment = await this.commentRepo.findOne({ where: { id: commentId, authorId: userId } });
    if (!comment) throw new NotFoundException('Comment not found');
    await this.commentRepo.remove(comment);
  }
}
