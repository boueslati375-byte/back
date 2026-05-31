import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Niche } from './entities/niche.entity';
import { SubNiche } from './entities/sub-niche.entity';
import { NichesService } from './niches.service';
import { NichesController } from './niches.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Niche, SubNiche])],
  controllers: [NichesController],
  providers: [NichesService],
  exports: [NichesService],
})
export class NichesModule {}
