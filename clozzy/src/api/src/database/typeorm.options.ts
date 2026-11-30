import type { DataSourceOptions } from 'typeorm'
import { Account } from '../accounts/entities/account.entity.js'
import { Session } from '../accounts/entities/session.entity.js'
import { MediaAsset } from '../media/entities/media-asset.entity.js'
import { RandomCallReport } from '../random-call/report.entity.js'
import { Ep01Conta1796000000000 } from './migrations/1796000000000-ep01-conta.js'
import { Ep02RandomCallReports1796100000000 } from './migrations/1796100000000-ep02-random-call-reports.js'

const POOL_SIZE = 10
const STATEMENT_TIMEOUT_MS = 5_000

/** Compartilhado entre a aplicação e o CLI de migrations. */
export function typeormOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    // fixa a tabela de controle em `public`: o `search_path` ("$user") mudaria para `clozzy`.
    // As entidades declaram o próprio schema.
    schema: 'public',
    entities: [Account, Session, MediaAsset, RandomCallReport],
    migrations: [Ep01Conta1796000000000, Ep02RandomCallReports1796100000000],
    synchronize: false,
    poolSize: POOL_SIZE,
    extra: { statement_timeout: STATEMENT_TIMEOUT_MS },
  }
}
