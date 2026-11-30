import { Controller, Get, Res } from '@nestjs/common'
import { SkipThrottle } from '@nestjs/throttler'
import { InjectDataSource } from '@nestjs/typeorm'
import type { Response } from 'express'
import { DataSource } from 'typeorm'
import { ObjectStorage } from '../storage/object-storage.port.js'

@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly storage: ObjectStorage,
  ) {}

  @Get('live')
  live() {
    return { status: 'ok' }
  }

  @Get('ready')
  async ready(@Res({ passthrough: true }) response: Response) {
    try {
      await Promise.all([this.dataSource.query('select 1'), this.storage.probe()])
      return { status: 'ok' }
    } catch {
      response.status(503)
      return { status: 'error' }
    }
  }
}
