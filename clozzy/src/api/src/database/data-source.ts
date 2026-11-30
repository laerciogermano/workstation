import 'reflect-metadata'
import { existsSync } from 'node:fs'
import { DataSource } from 'typeorm'
import { typeormOptions } from './typeorm.options.js'

// usado só pelo CLI (`npm run migration:run`)
if (existsSync('.env')) process.loadEnvFile('.env')

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL é obrigatória')

export default new DataSource(typeormOptions(url))
