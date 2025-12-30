/**
 * Search functionality using ripgrep.
 */
import { spawn } from 'node:child_process'

/**
 * Execute a ripgrep search in the given directory.
 * @param {string} query - The search query
 * @param {string} rootPath - The root directory to search in
 * @param {string[]} excludePatterns - Patterns to exclude from search
 * @returns {Promise<Array<{path: string, line: number, content: string}>>}
 */
export async function ripgrepSearch(query, rootPath, excludePatterns = []) {
  return new Promise((resolve, reject) => {
    const args = [
      '--json',
      '--line-number',
      '--no-heading',
      '--fixed-strings', // Treat query as literal text, not regex (prevents ReDoS)
    ]

    // Add exclude patterns
    for (const pattern of excludePatterns) {
      args.push('--glob', `!${pattern}`)
      // Also exclude directories
      args.push('--glob', `!${pattern}/**`)
    }

    args.push('--', query, '.')

    const rg = spawn('rg', args, {
      cwd: rootPath,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''

    rg.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    rg.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    rg.on('close', (code) => {
      // Exit code 1 means no matches found, which is not an error
      if (code !== 0 && code !== 1) {
        reject(new Error(`ripgrep exited with code ${code}: ${stderr}`))
        return
      }

      const results = []
      const lines = stdout.split('\n').filter(Boolean)

      for (const line of lines) {
        try {
          const json = JSON.parse(line)
          if (json.type === 'match') {
            const data = json.data
            // path.text is relative to the search directory, remove leading ./
            let path = data.path.text
            if (path.startsWith('./')) {
              path = path.slice(2)
            }
            const lineNumber = data.line_number
            const content = data.lines.text.trim()

            results.push({
              path,
              line: lineNumber,
              content,
            })
          }
        } catch {
          // Skip malformed lines
        }
      }

      resolve(results)
    })

    rg.on('error', (err) => {
      reject(err)
    })
  })
}
