// roda antes dos imports do teste: o ConfigModule lê o ambiente ao carregar o módulo
import { testEnv } from './support/test-env.js'

Object.assign(process.env, testEnv)
