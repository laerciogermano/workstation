import { Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { AccountDto } from './account.dto'
import { AccountsService } from './accounts.service'

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me')
export class MeController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @ApiOkResponse({ type: AccountDto })
  getMe(@CurrentAuth() auth: AuthContext) {
    return this.accounts.getDto(auth.accountId)
  }

  @Post('deactivate')
  @HttpCode(204)
  deactivate(@CurrentAuth() auth: AuthContext) {
    return this.accounts.deactivate(auth.accountId)
  }

  @Delete()
  @HttpCode(204)
  deleteMe(@CurrentAuth() auth: AuthContext) {
    return this.accounts.softDelete(auth.accountId)
  }
}
