import { Module } from '@nestjs/common'
import { AccountsModule } from './accounts/accounts.module.js'
import { CommonModule } from './common/common.module.js'
import { DatabaseModule } from './database/database.module.js'
import { RandomCallModule } from './random-call/random-call.module.js'
import { SessionsModule } from './sessions/sessions.module.js'

@Module({ imports: [CommonModule, DatabaseModule, AccountsModule, SessionsModule, RandomCallModule] })
export class AppModule {}
