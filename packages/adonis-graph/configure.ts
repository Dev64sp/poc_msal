import { existsSync, readFileSync, appendFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// Minimal typing for the Adonis configure command
type ConfigureCommand = {
  app: { appRoot: { toString(): string } }
  logger: {
    action(name: string): { succeeded(msg: string): void }
    log(msg: string): void
  }
}

const __dirname = dirname(fileURLToPath(import.meta.url))

/**
 * Called by `node ace configure @actuelburo/adonis-graph`.
 * Generates config/graph.ts, patches .env, and prints provider instructions.
 */
export async function configure(command: ConfigureCommand) {
  const stubsDir = resolve(__dirname, 'src/stubs')
  const appRoot = command.app.appRoot

  // 1) config/graph.ts
  const configDest = resolve(appRoot.toString(), 'config', 'graph.ts')
  if (!existsSync(configDest)) {
    const stub = readFileSync(resolve(stubsDir, 'config', 'graph.stub'), 'utf8')
    const { writeFileSync, mkdirSync } = await import('node:fs')
    mkdirSync(resolve(appRoot.toString(), 'config'), { recursive: true })
    writeFileSync(configDest, stub, 'utf8')
    command.logger.action('create').succeeded('config/graph.ts')
  } else {
    command.logger.action('skip').succeeded('config/graph.ts already exists')
  }

  // 2) .env entries
  const envDest = resolve(appRoot.toString(), '.env')
  const envStub = readFileSync(resolve(stubsDir, 'env.stub'), 'utf8')
  const existingEnv = existsSync(envDest) ? readFileSync(envDest, 'utf8') : ''

  if (!existingEnv.includes('GRAPH_TENANT_ID')) {
    appendFileSync(envDest, '\n' + envStub, 'utf8')
    command.logger.action('update').succeeded('.env (added GRAPH_* variables)')
  } else {
    command.logger.action('skip').succeeded('.env already contains GRAPH_* variables')
  }

  // 3) Provider registration instructions
  command.logger.log('')
  command.logger.log(
    '  📋 Register the provider in start/app.ts → providers array:\n'
  )
  command.logger.log(
    "     () => import('@actuelburo/adonis-graph/providers/graph_provider')\n"
  )
}
