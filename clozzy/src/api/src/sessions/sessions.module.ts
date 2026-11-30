import { Module } from '@nestjs/common'
import { AccountsModule } from '../accounts/accounts.module.js'
import { AuthModule } from '../auth/auth.module.js'
import { SessionsController } from './sessions.controller.js'
import { SessionsService } from './sessions.service.js'

@Module({
  imports: [AuthModule, AccountsModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
