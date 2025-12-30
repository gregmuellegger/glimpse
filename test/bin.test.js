import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

/**
 * Helper to start the glimpse server and wait for it to be ready.
 * @param {string[]} args - CLI arguments
 * @returns {Promise<{ proc: ChildProcess, port: number }>}
 */
async function startServer(args) {
  const proc = spawn('node', ['bin/glimpse.js', ...args], {
    cwd: '/workspaces/fileview',
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  const port = await new Promise((resolve, reject) => {
    let output = ''
    const timeout = setTimeout(() => {
      proc.kill()
      reject(new Error(`Timeout waiting for server. Output: ${output}`))
    }, 5000)

    proc.stdout.on('data', (data) => {
      output += data.toString()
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

  return { proc, port }
}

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
    const { proc, port } = await startServer(['--no-open', '-p', '0', testDir])

    try {
      // Verify the server is serving files
      const response = await fetch(`http://127.0.0.1:${port}/test.txt`)
      expect(response.status).toBe(200)
      expect(await response.text()).toBe('test content')
    } finally {
      proc.kill()
    }
  })

  it('passes --exclude patterns to server file index', async () => {
    // Create additional files for exclude testing
    await mkdir(join(testDir, 'secret'), { recursive: true })
    await writeFile(join(testDir, 'secret', 'data.txt'), 'secret data')
    await writeFile(join(testDir, 'visible.txt'), 'visible content')

    const { proc, port } = await startServer([
      '--no-open',
      '-p',
      '0',
      '--exclude',
      'secret',
      testDir,
    ])

    try {
      // Fetch the file index API
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)
      expect(response.status).toBe(200)

      const files = await response.json()

      // The 'secret' directory should be excluded from the file index
      expect(files).toContain('visible.txt')
      expect(files).toContain('test.txt')
      expect(files).not.toContain('secret/data.txt')
    } finally {
      proc.kill()
    }
  })
})
