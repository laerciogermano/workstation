// roda antes dos imports: o ConfigModule lê o ambiente ao carregar o módulo
import { testEnv } from './support/test-env'

Object.assign(process.env, testEnv)
