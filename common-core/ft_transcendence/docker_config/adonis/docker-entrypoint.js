import { execSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'

/**
 * No APP_KEY in the config: generate one in the container's own .env, kept across restarts.
 * The empty variable is removed, otherwise it would win over that file.
 */
if (!process.env.APP_KEY) {
  delete process.env.APP_KEY
  if (!existsSync('.env')) {
    // generate:key only fills an existing file
    writeFileSync('.env', '')
    execSync('node ace generate:key --force', { stdio: 'inherit' })
  }
}

/**
 * Run migrations before starting the server
 * when the MIGRATE environment variable is set.
 */
if (process.env.MIGRATE === 'true') {
  console.log('Running migrations...')
  execSync('node ace migration:run --force', { stdio: 'inherit' })
}

/**
 * Start the server
 */
console.log('Starting server...')
await import('./bin/server.js')
