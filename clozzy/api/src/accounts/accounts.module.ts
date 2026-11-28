import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { MediaModule } from '../media/media.module'
import { AccountsService } from './accounts.service'
import { AvatarController } from './avatar.controller'
import { MeController } from './me.controller'

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [MeController, AvatarController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
