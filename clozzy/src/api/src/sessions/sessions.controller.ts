import { Body, Controller, Delete, Header, HttpCode, Post, Req, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import type { Request } from 'express'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator.js'
import { SessionGuard } from '../auth/session.guard.js'
import { RateLimit } from '../common/rate-limit.js'
import { BadgeSessionDto } from './dto/badge-session.dto.js'
import { CreateSessionDto } from './dto/create-session.dto.js'
import { SessionResponseDto } from './dto/session-response.dto.js'
import { SessionsService, type RequestOrigin } from './sessions.service.js'

@ApiTags('sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RateLimit('sessions')
  @ApiOkResponse({ type: SessionResponseDto })
  create(@Body() dto: CreateSessionDto, @Req() request: Request) {
    return this.sessions.open({ ...dto, origin: originOf(request) })
  }

  @Post('badge')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RateLimit('badge')
  @ApiOkResponse({ type: SessionResponseDto })
  createFromBadge(@Body() dto: BadgeSessionDto, @Req() request: Request) {
    return this.sessions.openByBadge({ ...dto, origin: originOf(request) })
  }

  @Delete('current')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  @UseGuards(SessionGuard)
  revokeCurrent(@CurrentAuth() auth: AuthContext) {
    return this.sessions.revoke(auth.sessionId)
  }
}

function originOf(request: Request): RequestOrigin {
  return { ip: request.ip, userAgent: request.headers['user-agent'] }
}
