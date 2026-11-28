import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common'
import type { Response } from 'express'

export type ErrorEnvelope = { error: { code: string; message: string } }

const DEFAULTS: Record<number, [code: string, message: string]> = {
  400: ['validation_error', 'Requisição inválida.'],
  401: ['unauthorized', 'Não autorizado.'],
  403: ['forbidden', 'Acesso negado.'],
  404: ['not_found', 'Não encontrado.'],
  413: ['payload_too_large', 'Conteúdo grande demais.'],
  415: ['unsupported_media_type', 'Tipo de arquivo não aceito.'],
  429: ['rate_limited', 'Muitas tentativas. Aguarde um instante.'],
}

/**
 * Converte qualquer erro em `{ error: { code, message } }`.
 * Código próprio: `new HttpException({ code, message }, status)`.
 * Mensagens de bibliotecas são descartadas: podem repetir trechos do body.
 */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const status = statusOf(exception)
    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception))
    }
    host.switchToHttp().getResponse<Response>().status(status).json(envelope(exception, status))
  }
}

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus()
  // erros do Express (ex.: body acima do limite) trazem `status`
  const status = (exception as { status?: unknown } | null)?.status
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500
}

function envelope(exception: unknown, status: number): ErrorEnvelope {
  const [code, message] =
    DEFAULTS[status] ??
    (status >= 500 ? ['internal_error', 'Erro interno.'] : ['validation_error', 'Requisição inválida.'])

  if (status < 500 && exception instanceof HttpException) {
    const body = exception.getResponse() as { code?: unknown; message?: unknown }
    if (typeof body.code === 'string') {
      return { error: { code: body.code, message: typeof body.message === 'string' ? body.message : message } }
    }
    // ValidationPipe devolve a lista de campos inválidos
    if (Array.isArray(body.message)) return { error: { code, message: body.message.join('; ') } }
  }
  return { error: { code, message } }
}
