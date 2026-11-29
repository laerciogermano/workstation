import { Body, Controller, Delete, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common'
import { ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator'
import { SessionGuard } from '../auth/session.guard'
import { clearSessionCookie, DEVICE_COOKIE, readCookie, setSessionCookies } from '../auth/session-cookie'
import { BadgeSessionDto, CreateSessionDto } from '../common/empty-meta.dto'
import { BADGE_RATE_LIMIT, SESSIONS_RATE_LIMIT } from '../common/env'
import { SessionResponseDto } from './dto/session-response.dto'
import { SessionsService } from './sessions.service'

@ApiTags('sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: SESSIONS_RATE_LIMIT, ttl: 60_000 } })
  @ApiOkResponse({ type: SessionResponseDto })
  async create(@Body() dto: CreateSessionDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const opened = await this.sessions.openSession(readCookie(request.headers.cookie, DEVICE_COOKIE), dto.body?.reactivate ?? false, metaOf(request))
    setSessionCookies(response, opened.sessionToken, opened.deviceToken)
    return opened.body
  }

  @Post('badge')
  @HttpCode(200)
  @Throttle({ default: { limit: BADGE_RATE_LIMIT, ttl: 60_000 } })
  @ApiOkResponse({ type: SessionResponseDto })
  async createFromBadge(@Body() dto: BadgeSessionDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const opened = await this.sessions.openByBadge(
      readCookie(request.headers.cookie, DEVICE_COOKIE),
      dto.body.code,
      dto.body.reactivate ?? false,
      metaOf(request),
    )
    setSessionCookies(response, opened.sessionToken, opened.deviceToken)
    return opened.body
  }

  @Delete('current')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async revokeCurrent(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) response: Response) {
    await this.sessions.revoke(auth.sessionId)
    clearSessionCookie(response)
    response.status(204)
  }
}

function metaOf(request: Request) {
  return { ip: request.ip, userAgent: request.headers['user-agent'] }
}
