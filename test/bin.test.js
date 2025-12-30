import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('bin/glimpse.js', () => {
  let testDir

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-bin-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
    await writeFile(join(testDir, 'test.txt'), 'test content')
  })

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true })
  })

  it('starts server and serves files', async () => {
    // Start the server
    const proc = spawn('node', ['bin/glimpse.js', '--no-open', '-p', '0', testDir], {
      cwd: '/workspaces/fileview',
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    // Wait for server to start and capture the port
    const port = await new Promise((resolve, reject) => {
      let output = ''
      const timeout = setTimeout(() => {
        proc.kill()
        reject(new Error(`Timeout waiting for server. Output: ${output}`))
      }, 5000)

      proc.stdout.on('data', (data) => {
        output += data.toString()
        // Look for port in output like "Listening on http://127.0.0.1:12345"
        const match = output.match(/Listening on http:\/\/[\d.]+:(\d+)/)
        if (match) {
          clearTimeout(timeout)
          resolve(parseInt(match[1], 10))
        }
      })

      proc.stderr.on('data', (data) => {
        output += data.toString()
      })

      proc.on('error', (err) => {
        clearTimeout(timeout)
        reject(err)
      })
    })

    try {
      // Verify the server is serving files
      const response = await fetch(`http://127.0.0.1:${port}/test.txt`)
      expect(response.status).toBe(200)
      expect(await response.text()).toBe('test content')
    } finally {
      proc.kill()
    }
  })
})
