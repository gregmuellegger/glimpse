import { Hono } from 'hono'
import { serve } from '@hono/node-server'

/**
 * Create a Glimpse server instance.
 * @param {{ rootPath: string }} options
 * @returns {{ app: Hono, start: (opts: { port: number, host: string }) => Promise<import('http').Server> }}
 */
export function createServer({ rootPath }) {
  const app = new Hono()

  /**
   * Start the HTTP server.
   * @param {{ port: number, host: string }} opts
   * @returns {Promise<import('http').Server>}
   */
  async function start({ port, host }) {
    return new Promise((resolve) => {
      const server = serve(
        {
          fetch: app.fetch,
          port,
          hostname: host,
        },
        (info) => {
          resolve(server)
        }
      )
    })
  }

  return { app, start }
}
