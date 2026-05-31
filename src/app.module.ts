import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PostsModule } from './posts/posts.module';
import { MeetupsModule } from './meetups/meetups.module';
import { ChatModule } from './chat/chat.module';
import { GroupsModule } from './groups/groups.module';
import { ChannelsModule } from './channels/channels.module';
import { NotificationsModule } from './notifications/notifications.module';
import { RealtimeModule } from './realtime/realtime.module';
import { NichesModule } from './niches/niches.module';
import { XpsTVModule } from './xpstv/xpstv.module';

import { User } from './users/entities/user.entity';
import { Role } from './roles/entities/role.entity';
import { Post } from './posts/entities/post.entity';
import { Comment } from './posts/entities/comment.entity';
import { Like } from './posts/entities/like.entity';
import { Meetup } from './meetups/entities/meetup.entity';
import { MeetupMember } from './meetups/entities/meetup-member.entity';
import { Conversation } from './chat/entities/conversation.entity';
import { Message } from './chat/entities/message.entity';
import { Group } from './groups/entities/group.entity';
import { GroupMember } from './groups/entities/group-member.entity';
import { GroupMessage } from './groups/entities/group-message.entity';
import { Channel } from './channels/entities/channel.entity';
import { ChannelMember } from './channels/entities/channel-member.entity';
import { ChannelMessage } from './channels/entities/channel-message.entity';
import { Notification } from './notifications/entities/notification.entity';
import { Follow } from './users/entities/follow.entity';
import { Niche } from './niches/entities/niche.entity';
import { SubNiche } from './niches/entities/sub-niche.entity';
import { XpsTVVideo } from './xpstv/entities/xpstv-video.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [
          User, Role, Post, Comment, Like, Meetup, MeetupMember,
          Conversation, Message,
          Group, GroupMember, GroupMessage,
          Channel, ChannelMember, ChannelMessage,
          Notification, Follow,
          Niche, SubNiche,
          XpsTVVideo,
        ],
        synchronize: true,
      }),
    }),
    AuthModule,
    UsersModule,
    RolesModule,
    PostsModule,
    MeetupsModule,
    ChatModule,
    GroupsModule,
    ChannelsModule,
    NotificationsModule,
    RealtimeModule,
    NichesModule,
    XpsTVModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
