import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createServer } from '../src/server/index.js'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('createServer', () => {
  let testDir
  let server

  beforeEach(async () => {
    // Create a unique temp directory for each test
    testDir = join(tmpdir(), `glimpse-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    // Clean up server if running
    if (server) {
      server.close()
      server = null
    }
    // Clean up temp directory
    await rm(testDir, { recursive: true, force: true })
  })

  it('creates an app with the given root path', () => {
    const { app } = createServer({ rootPath: testDir })
    expect(app).toBeDefined()
    expect(typeof app.fetch).toBe('function')
  })

  it('starts server on specified port and host', async () => {
    const { app, start } = createServer({ rootPath: testDir })

    server = await start({ port: 0, host: '127.0.0.1' })

    // Port 0 means OS assigns an available port
    const address = server.address()
    expect(address.port).toBeGreaterThan(0)
    expect(address.address).toBe('127.0.0.1')
  })
})
