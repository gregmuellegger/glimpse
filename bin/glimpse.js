#!/usr/bin/env node

import { resolve } from 'node:path'
import { parseArgs } from '../src/cli.js'
import { createServer } from '../src/server/index.js'

const args = parseArgs(process.argv.slice(2))

const rootPath = resolve(args.path)

// Basic auth can come from CLI or environment variable
const basicAuth = args.basicAuth || process.env.GLIMPSE_BASICAUTH || null

const { start } = createServer({
  rootPath,
  excludePatterns: args.exclude,
  basicAuth,
  renderers: args.render,
})

const server = await start({ port: args.port, host: args.host })

const address = server.address()
console.log(`Listening on http://${address.address}:${address.port}`)
console.log(`Serving files from: ${rootPath}`)

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...')
  server.close()
  process.exit(0)
})

process.on('SIGTERM', () => {
  server.close()
  process.exit(0)
})
