import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdir, writeFile, rm, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import WebSocket from 'ws'
import { createServer } from '../src/server/index.js'

describe('Live reload WebSocket integration', () => {
  let testDir
  let server
  let wsClient

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-livereload-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    if (wsClient) {
      wsClient.close()
      wsClient = null
    }
    if (server) {
      await server.close()
      server = null
    }
    await rm(testDir, { recursive: true, force: true })
  })

  it('starts WebSocket server alongside HTTP server', async () => {
    const { start } = createServer({ rootPath: testDir })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    wsClient = new WebSocket(wsUrl)

    await new Promise((resolve, reject) => {
      wsClient.on('open', resolve)
      wsClient.on('error', reject)
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 2000)
    })

    expect(wsClient.readyState).toBe(WebSocket.OPEN)
  })

  it('sends change message when file is modified', async () => {
    // Create initial file
    const testFile = join(testDir, 'test.md')
    await writeFile(testFile, 'initial content')

    const { start } = createServer({ rootPath: testDir })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    wsClient = new WebSocket(wsUrl)

    const messages = []
    await new Promise((resolve, reject) => {
      wsClient.on('open', resolve)
      wsClient.on('error', reject)
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 2000)
    })

    wsClient.on('message', (data) => {
      messages.push(JSON.parse(data.toString()))
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 150))

    // Modify the file
    await writeFile(testFile, 'modified content')

    // Wait for event
    await new Promise((resolve) => setTimeout(resolve, 400))

    const changeMsg = messages.find((m) => m.type === 'change')
    expect(changeMsg).toBeDefined()
    expect(changeMsg.path).toBe('/test.md')
  })

  it('sends add message when file is created', async () => {
    const { start } = createServer({ rootPath: testDir })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    wsClient = new WebSocket(wsUrl)

    const messages = []
    await new Promise((resolve, reject) => {
      wsClient.on('open', resolve)
      wsClient.on('error', reject)
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 2000)
    })

    wsClient.on('message', (data) => {
      messages.push(JSON.parse(data.toString()))
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 150))

    // Create a new file
    const newFile = join(testDir, 'new-file.md')
    await writeFile(newFile, 'new content')

    // Wait for event
    await new Promise((resolve) => setTimeout(resolve, 400))

    const addMsg = messages.find((m) => m.type === 'add')
    expect(addMsg).toBeDefined()
    expect(addMsg.path).toBe('/new-file.md')
  })

  it('sends unlink message when file is deleted', async () => {
    // Create initial file
    const testFile = join(testDir, 'to-delete.md')
    await writeFile(testFile, 'will be deleted')

    const { start } = createServer({ rootPath: testDir })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    wsClient = new WebSocket(wsUrl)

    const messages = []
    await new Promise((resolve, reject) => {
      wsClient.on('open', resolve)
      wsClient.on('error', reject)
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 2000)
    })

    wsClient.on('message', (data) => {
      messages.push(JSON.parse(data.toString()))
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 150))

    // Delete the file
    await unlink(testFile)

    // Wait for event
    await new Promise((resolve) => setTimeout(resolve, 400))

    const unlinkMsg = messages.find((m) => m.type === 'unlink')
    expect(unlinkMsg).toBeDefined()
    expect(unlinkMsg.path).toBe('/to-delete.md')
  })

  it('does not send messages for excluded paths', async () => {
    // Create node_modules directory
    const nodeModulesDir = join(testDir, 'node_modules')
    await mkdir(nodeModulesDir, { recursive: true })

    const { start } = createServer({
      rootPath: testDir,
      excludePatterns: ['custom-excluded'],
    })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    wsClient = new WebSocket(wsUrl)

    const messages = []
    await new Promise((resolve, reject) => {
      wsClient.on('open', resolve)
      wsClient.on('error', reject)
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 2000)
    })

    wsClient.on('message', (data) => {
      messages.push(JSON.parse(data.toString()))
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 150))

    // Create file in excluded directory (default exclude)
    const excludedFile = join(nodeModulesDir, 'pkg.js')
    await writeFile(excludedFile, 'excluded')

    // Create file in custom excluded directory
    const customExcludedDir = join(testDir, 'custom-excluded')
    await mkdir(customExcludedDir, { recursive: true })
    const customExcludedFile = join(customExcludedDir, 'file.js')
    await writeFile(customExcludedFile, 'also excluded')

    // Create file in non-excluded directory
    const includedFile = join(testDir, 'included.md')
    await writeFile(includedFile, 'included')

    // Wait for events
    await new Promise((resolve) => setTimeout(resolve, 400))

    // Should only have event for included file
    const excludedMessages = messages.filter(
      (m) => m.path.includes('node_modules') || m.path.includes('custom-excluded')
    )
    expect(excludedMessages).toHaveLength(0)

    const includedMessages = messages.filter((m) => m.path.includes('included.md'))
    expect(includedMessages.length).toBeGreaterThan(0)
  })

  it('broadcasts to multiple connected clients', async () => {
    const { start } = createServer({ rootPath: testDir })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    // Connect two clients
    const client1 = new WebSocket(wsUrl)
    const client2 = new WebSocket(wsUrl)

    const messages1 = []
    const messages2 = []

    await Promise.all([
      new Promise((resolve, reject) => {
        client1.on('open', resolve)
        client1.on('error', reject)
        setTimeout(() => reject(new Error('Client1 connection timeout')), 2000)
      }),
      new Promise((resolve, reject) => {
        client2.on('open', resolve)
        client2.on('error', reject)
        setTimeout(() => reject(new Error('Client2 connection timeout')), 2000)
      }),
    ])

    client1.on('message', (data) => messages1.push(JSON.parse(data.toString())))
    client2.on('message', (data) => messages2.push(JSON.parse(data.toString())))

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 150))

    // Create a file
    const newFile = join(testDir, 'broadcast-test.md')
    await writeFile(newFile, 'content')

    // Wait for events
    await new Promise((resolve) => setTimeout(resolve, 400))

    // Both clients should receive the message
    expect(messages1.find((m) => m.path === '/broadcast-test.md')).toBeDefined()
    expect(messages2.find((m) => m.path === '/broadcast-test.md')).toBeDefined()

    // Cleanup
    client1.close()
    client2.close()
    wsClient = null // Prevent afterEach from trying to close
  })

  it('handles client disconnection gracefully', async () => {
    const { start } = createServer({ rootPath: testDir })
    server = await start({ port: 0, host: '127.0.0.1' })

    const port = server.address().port
    const wsUrl = `ws://127.0.0.1:${port}/_glimpse/ws`

    wsClient = new WebSocket(wsUrl)

    await new Promise((resolve, reject) => {
      wsClient.on('open', resolve)
      wsClient.on('error', reject)
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 2000)
    })

    // Close the client
    wsClient.close()
    wsClient = null

    // Wait a moment
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Create a file - should not cause any errors
    const testFile = join(testDir, 'after-disconnect.md')
    await writeFile(testFile, 'content')

    // Wait for potential event processing - server should handle this gracefully
    await new Promise((resolve) => setTimeout(resolve, 300))

    // If we get here without errors, the test passes
    expect(true).toBe(true)
  })
})
