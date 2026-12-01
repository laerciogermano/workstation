import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AccountsModule } from '../accounts/accounts.module.js'
import { AuthModule } from '../auth/auth.module.js'
import { MediaModule } from '../media/media.module.js'
import { Clock, systemClock } from './clock.js'
import { IceService } from './ice.service.js'
import { JoinLimiter } from './join-limiter.js'
import { LikeLimiter } from './like-limiter.js'
import { MatchRegistry } from './match-registry.js'
import { MatchmakingService } from './matchmaking.service.js'
import { RandomCallGateway } from './random-call.gateway.js'
import { RandomCallReport } from './report.entity.js'
import { ReportsController } from './reports.controller.js'
import { ReportsService } from './reports.service.js'

@Module({
  imports: [AuthModule, AccountsModule, MediaModule, TypeOrmModule.forFeature([RandomCallReport])],
  controllers: [ReportsController],
  providers: [
    { provide: Clock, useValue: systemClock },
    MatchRegistry,
    MatchmakingService,
    IceService,
    JoinLimiter,
    LikeLimiter,
    ReportsService,
    RandomCallGateway,
  ],
})
export class RandomCallModule {}
