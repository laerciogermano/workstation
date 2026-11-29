import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions'
import { Account } from '../accounts/entities/account.entity'
import { Session } from '../accounts/entities/session.entity'
import { MediaAsset } from '../media/entities/media-asset.entity'
import { Ep01Conta1795824000000 } from './migrations/1795824000000-ep01-conta'
import { Ep01SessaoCracha1795900000000 } from './migrations/1795900000000-ep01-sessao-cracha'

/** Compartilhado entre a aplicação e o CLI de migrations. */
export function typeormOptions(url: string): PostgresConnectionOptions {
  return {
    type: 'postgres',
    url,
    // fixa a tabela de controle em `public`: o `search_path` ("$user") mudaria para `clozzy`.
    // As entidades declaram o próprio schema.
    schema: 'public',
    entities: [Account, Session, MediaAsset],
    migrations: [Ep01Conta1795824000000, Ep01SessaoCracha1795900000000],
    synchronize: false,
  }
}
