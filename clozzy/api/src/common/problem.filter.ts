import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common'
import type { Response } from 'express'

const TITLES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
}

const CODES: Record<number, string> = {
  400: 'validation_error',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
  429: 'rate_limited',
  500: 'internal_error',
  503: 'service_unavailable',
}

type Problem = {
  type: 'about:blank'
  title: string
  status: number
  code: string
  errors?: string[]
}

@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const response = http.getResponse<Response>()
    const status = statusOf(exception)
    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception))
    const problem = problemOf(exception, status)
    response.status(status).json({ meta: { requestId: response.locals.requestId }, body: problem })
  }
}

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus()
  if (isMulterTooLarge(exception)) return 413
  const status = (exception as { status?: unknown } | null)?.status
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500
}

function isMulterTooLarge(exception: unknown): boolean {
  return exception instanceof Error && exception.name === 'MulterError' && (exception as { code?: string }).code === 'LIMIT_FILE_SIZE'
}

function problemOf(exception: unknown, status: number): Problem {
  const problem: Problem = {
    type: 'about:blank',
    title: TITLES[status] ?? (status >= 500 ? 'Internal Server Error' : 'Bad Request'),
    status,
    code: CODES[status] ?? (status >= 500 ? 'internal_error' : 'validation_error'),
  }
  if (status >= 500 || !(exception instanceof HttpException)) return problem
  const body = exception.getResponse()
  if (typeof body !== 'object' || body === null) return problem
  const record = body as { code?: unknown; message?: unknown }
  if (typeof record.code === 'string') problem.code = record.code
  if (Array.isArray(record.message)) problem.errors = record.message.filter((item): item is string => typeof item === 'string')
  return problem
}
