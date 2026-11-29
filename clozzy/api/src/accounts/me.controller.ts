import { Body, Controller, Delete, Get, Header, HttpCode, Patch, Post, Res, UseGuards } from '@nestjs/common'
import { ApiOkResponse, ApiTags } from '@nestjs/swagger'
import type { Response } from 'express'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator'
import { SessionGuard } from '../auth/session.guard'
import { clearDeviceCookie, clearSessionCookie } from '../auth/session-cookie'
import { UpdateNameDto } from '../common/empty-meta.dto'
import { AccountDto } from './account.dto'
import { AccountsService } from './accounts.service'

@ApiTags('me')
@UseGuards(SessionGuard)
@Controller('me')
export class MeController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @ApiOkResponse({ type: AccountDto })
  getMe(@CurrentAuth() auth: AuthContext) {
    return this.accounts.getDto(auth.accountId)
  }

  @Patch()
  @ApiOkResponse({ type: AccountDto })
  updateMe(@CurrentAuth() auth: AuthContext, @Body() dto: UpdateNameDto) {
    const name = dto.body.displayName
    return this.accounts.rename(auth.accountId, name === '' ? null : name)
  }

  @Get('badge')
  @Header('Cache-Control', 'no-store')
  getBadge(@CurrentAuth() auth: AuthContext) {
    return this.accounts.badgeCode(auth.accountId).then((code) => ({ code }))
  }

  @Post('deactivate')
  @HttpCode(204)
  async deactivate(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) response: Response) {
    await this.accounts.deactivate(auth.accountId)
    response.status(204)
  }

  @Delete()
  @HttpCode(204)
  async deleteMe(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) response: Response) {
    await this.accounts.softDelete(auth.accountId)
    clearSessionCookie(response)
    clearDeviceCookie(response)
    response.status(204)
  }
}
