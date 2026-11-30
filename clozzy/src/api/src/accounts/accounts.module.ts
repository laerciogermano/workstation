import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { MediaModule } from '../media/media.module.js'
import { AccountsService } from './accounts.service.js'
import { AvatarController } from './avatar.controller.js'
import { MeController } from './me.controller.js'

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [MeController, AvatarController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
