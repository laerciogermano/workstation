import { Body, Controller, Delete, HttpCode, Post, Req, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { ThrottlerGuard } from '@nestjs/throttler'
import type { Request } from 'express'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { CreateSessionDto } from './dto/create-session.dto'
import { SessionResponseDto } from './dto/session-response.dto'
import { SessionsService } from './sessions.service'

@ApiTags('sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @ApiOkResponse({ type: SessionResponseDto })
  create(@Body() dto: CreateSessionDto, @Req() request: Request) {
    return this.sessions.openSession(dto.clientUuid, dto.reactivate ?? false, {
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    })
  }

  @Delete('current')
  @HttpCode(204)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  revokeCurrent(@CurrentAuth() auth: AuthContext) {
    return this.sessions.revoke(auth.sessionId)
  }
}
