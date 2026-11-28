import { Module } from '@nestjs/common'
import { AccountsModule } from './accounts/accounts.module'
import { CommonModule } from './common/common.module'
import { DatabaseModule } from './database/database.module'
import { SessionsModule } from './sessions/sessions.module'

@Module({ imports: [CommonModule, DatabaseModule, AccountsModule, SessionsModule] })
export class AppModule {}
