/**
 * Example Glimpse Server
 *
 * This file demonstrates JavaScript syntax highlighting in Glimpse.
 */

import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { readFile } from 'node:fs/promises';

// Constants
const PORT = process.env.PORT || 3000;
const HOST = '127.0.0.1';

/**
 * Create the application
 * @returns {Hono} The Hono application instance
 */
function createApp() {
  const app = new Hono();

  // Middleware
  app.use('*', async (c, next) => {
    const start = Date.now();
    await next();
    const duration = Date.now() - start;
    console.log(`${c.req.method} ${c.req.path} - ${duration}ms`);
  });

  // Routes
  app.get('/', (c) => {
    return c.json({
      message: 'Welcome to Glimpse!',
      version: '1.0.0',
      endpoints: ['/api/files', '/api/search'],
    });
  });

  app.get('/api/files', async (c) => {
    // Return file listing
    const files = await getFileList();
    return c.json(files);
  });

  app.get('/api/search', async (c) => {
    const query = c.req.query('q');
    if (!query) {
      return c.json({ error: 'Query required' }, 400);
    }

    const results = await searchFiles(query);
    return c.json(results);
  });

  return app;
}

/**
 * Get list of files
 * @returns {Promise<string[]>}
 */
async function getFileList() {
  // Implementation would go here
  return ['README.md', 'docs/guide.md'];
}

/**
 * Search files for content
 * @param {string} query - Search query
 * @returns {Promise<Array<{path: string, line: number, content: string}>>}
 */
async function searchFiles(query) {
  // Ripgrep integration would go here
  return [];
}

// Start server
const app = createApp();
serve({ fetch: app.fetch, port: PORT, hostname: HOST }, (info) => {
  console.log(`Server running at http://${info.address}:${info.port}`);
});

export { createApp };
