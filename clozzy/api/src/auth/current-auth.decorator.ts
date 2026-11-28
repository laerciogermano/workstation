import { createParamDecorator, type ExecutionContext } from '@nestjs/common'

/** IDs internos (`bigint`) da conta e da sessão autenticadas. */
export type AuthContext = { accountId: string; sessionId: string }

export const CurrentAuth = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<{ user: AuthContext }>().user,
)
