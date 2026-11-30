import { Body, Controller, Delete, Get, Header, HttpCode, Patch, Post, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator.js'
import { SessionGuard } from '../auth/session.guard.js'
import { AccountDto, BadgeDto } from './account.dto.js'
import { AccountsService } from './accounts.service.js'
import { UpdateNameDto } from './update-name.dto.js'

@ApiTags('me')
@ApiBearerAuth()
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
    return this.accounts.rename(auth.accountId, dto.displayName)
  }

  @Get('badge')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: BadgeDto })
  async getBadge(@CurrentAuth() auth: AuthContext): Promise<BadgeDto> {
    return { code: await this.accounts.badgeCode(auth.accountId) }
  }

  @Post('deactivate')
  @HttpCode(204)
  @ApiNoContentResponse()
  deactivate(@CurrentAuth() auth: AuthContext) {
    return this.accounts.deactivate(auth.accountId)
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  deleteMe(@CurrentAuth() auth: AuthContext) {
    return this.accounts.softDelete(auth.accountId)
  }
}
