import { STATUS_CODES } from 'node:http'
import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { Response } from 'express'

const CODES: Record<number, string> = {
  400: 'validation_error',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
  429: 'rate_limited',
  503: 'service_unavailable',
}

type Problem = {
  type: 'about:blank'
  title: string
  status: number
  code: string
  errors?: string[]
}

/**
 * Todo erro sai em RFC 9457. Código próprio: `new HttpException({ code }, status)`.
 * Mensagens de bibliotecas são descartadas: podem repetir trechos do corpo.
 */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const status = statusOf(exception)
    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception))
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .type('application/problem+json')
      .json(problemOf(exception, status))
  }
}

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus()
  // erros do Express (ex.: corpo acima do limite) trazem `status`
  const status = (exception as { status?: unknown } | null)?.status
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500
}

function problemOf(exception: unknown, status: number): Problem {
  const problem: Problem = {
    type: 'about:blank',
    title: STATUS_CODES[status] ?? 'Error',
    status,
    code: CODES[status] ?? (status >= 500 ? 'internal_error' : 'validation_error'),
  }
  if (status >= 500 || !(exception instanceof HttpException)) return problem
  const body = exception.getResponse()
  if (typeof body !== 'object') return problem
  const { code, message } = body as { code?: unknown; message?: unknown }
  if (typeof code === 'string') problem.code = code
  // o ValidationPipe devolve a lista de campos inválidos
  if (Array.isArray(message)) problem.errors = message.filter((item): item is string => typeof item === 'string')
  return problem
}
