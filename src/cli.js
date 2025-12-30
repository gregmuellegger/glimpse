/**
 * Check if a string looks like a flag (starts with -).
 * @param {string|undefined} value
 * @returns {boolean}
 */
function isFlag(value) {
  return value === undefined || value.startsWith('-')
}

/**
 * Get the next argument value, throwing if missing or another flag.
 * @param {string[]} args - All arguments
 * @param {number} currentIndex - Index of the current flag
 * @param {string} flagName - Name of the flag for error messages
 * @returns {string}
 */
function getNextValue(args, currentIndex, flagName) {
  const nextValue = args[currentIndex + 1]
  if (isFlag(nextValue)) {
    throw new Error(`${flagName} requires a value`)
  }
  return nextValue
}

/**
 * Parse command-line arguments for the glimpse CLI.
 * @param {string[]} args - Command line arguments (without node and script path)
 * @returns {{ port: number, host: string, open: boolean, path: string, exclude: string[], basicAuth: string|null, render: string[] }}
 */
export function parseArgs(args) {
  const result = {
    port: 5050,
    host: '127.0.0.1',
    open: true,
    path: '.',
    exclude: [],
    basicAuth: null,
    render: [],
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]

    if (arg === '--port' || arg === '-p') {
      const portStr = getNextValue(args, i, arg)
      const port = parseInt(portStr, 10)
      if (Number.isNaN(port)) {
        throw new Error(`Invalid port: "${portStr}"`)
      }
      result.port = port
      i++ // consume the value
    } else if (arg === '--host') {
      result.host = getNextValue(args, i, arg)
      i++ // consume the value
    } else if (arg === '--exclude' || arg === '-e') {
      result.exclude.push(getNextValue(args, i, arg))
      i++ // consume the value
    } else if (arg === '--basicauth') {
      result.basicAuth = getNextValue(args, i, arg)
      i++ // consume the value
    } else if (arg === '--render' || arg === '-r') {
      result.render.push(getNextValue(args, i, arg))
      i++ // consume the value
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
