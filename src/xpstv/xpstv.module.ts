import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { XpsTVVideo } from './entities/xpstv-video.entity';
import { XpsTVService } from './xpstv.service';
import { XpsTVController } from './xpstv.controller';

@Module({
  imports: [TypeOrmModule.forFeature([XpsTVVideo])],
  controllers: [XpsTVController],
  providers: [XpsTVService],
})
export class XpsTVModule {}
