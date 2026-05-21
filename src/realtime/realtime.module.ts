import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RealtimeGateway } from './realtime.gateway';
import { UsersModule } from '../users/users.module';
import { ChatModule } from '../chat/chat.module';
import { GroupsModule } from '../groups/groups.module';
import { ChannelsModule } from '../channels/channels.module';
import { CallsModule } from '../calls/calls.module';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET'),
      }),
    }),
    UsersModule,
    ChatModule,
    GroupsModule,
    ChannelsModule,
    CallsModule,
  ],
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
