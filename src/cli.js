/**
 * Parse command-line arguments for the glimpse CLI.
 * @param {string[]} args - Command line arguments (without node and script path)
 * @returns {{ port: number, host: string, open: boolean, path: string }}
 */
export function parseArgs(args) {
  const result = {
    port: 5050,
    host: '127.0.0.1',
    open: true,
    path: '.',
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]

    if (arg === '--port' || arg === '-p') {
      result.port = parseInt(args[++i], 10)
    } else if (arg === '--host') {
      result.host = args[++i]
    } else if (arg === '--open') {
      result.open = true
    } else if (arg === '--no-open') {
      result.open = false
    } else if (!arg.startsWith('-')) {
      result.path = arg
    }
  }

  return result
}
