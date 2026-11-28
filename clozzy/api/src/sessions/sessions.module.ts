import { Module } from '@nestjs/common'
import { AccountsModule } from '../accounts/accounts.module'
import { AuthModule } from '../auth/auth.module'
import { SessionsController } from './sessions.controller'
import { SessionsService } from './sessions.service'

@Module({
  imports: [AuthModule, AccountsModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
