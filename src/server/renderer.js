/**
 * Custom file type renderer support.
 */

const VALID_OUTPUT_TYPES = new Set(['html', 'svg', 'image', 'markdown', 'text'])

/**
 * Parse a renderer specification string.
 * Format: ".ext=command:outputtype"
 * @param {string} spec - The renderer specification
 * @returns {{ extension: string, command: string, outputType: string }}
 */
export function parseRendererSpec(spec) {
  const equalsIndex = spec.indexOf('=')
  if (equalsIndex === -1) {
    throw new Error(`Invalid renderer spec: "${spec}" - expected format ".ext=command:outputtype"`)
  }

  const extension = spec.slice(0, equalsIndex)
  if (!extension || !extension.startsWith('.')) {
    throw new Error(`Invalid renderer spec: "${spec}" - extension must start with "."`)
  }

  const rest = spec.slice(equalsIndex + 1)
  const colonIndex = rest.lastIndexOf(':')
  if (colonIndex === -1) {
    throw new Error(`Invalid renderer spec: "${spec}" - expected format ".ext=command:outputtype"`)
  }

  const command = rest.slice(0, colonIndex)
  const outputType = rest.slice(colonIndex + 1)

  if (!command) {
    throw new Error(`Invalid renderer spec: "${spec}" - command cannot be empty`)
  }

  if (!VALID_OUTPUT_TYPES.has(outputType)) {
    throw new Error(`Invalid output type: "${outputType}" - must be one of: ${[...VALID_OUTPUT_TYPES].join(', ')}`)
  }

  return { extension, command, outputType }
}

/**
 * Create a map of renderers from an array of specs.
 * @param {string[]} specs - Array of renderer specifications
 * @returns {Map<string, { command: string, outputType: string }>}
 */
export function createRendererMap(specs) {
  const map = new Map()

  for (const spec of specs) {
    const { extension, command, outputType } = parseRendererSpec(spec)
    map.set(extension, { command, outputType })
  }

  return map
}
