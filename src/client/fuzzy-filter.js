/**
 * Fuzzy filtering for file picker search.
 */

/**
 * Perform fuzzy matching of a query against a string.
 * @param {string} query - The search query
 * @param {string} str - The string to match against
 * @returns {{ matched: boolean, score: number, indices: number[] }}
 */
export function fuzzyMatch(query, str) {
  if (query === '') {
    return { matched: true, score: 0, indices: [] }
  }

  const queryLower = query.toLowerCase()
  const strLower = str.toLowerCase()

  let queryIndex = 0
  let score = 0
  let prevMatchIndex = -1
  const indices = []

  for (let strIndex = 0; strIndex < strLower.length && queryIndex < queryLower.length; strIndex++) {
    if (strLower[strIndex] === queryLower[queryIndex]) {
      indices.push(strIndex)

      // Bonus for consecutive matches
      if (prevMatchIndex === strIndex - 1) {
        score += 10
      } else {
        score += 1
      }

      // Bonus for match at word boundary (start of string, after - or _ or /)
      if (strIndex === 0 || /[-_/]/.test(str[strIndex - 1])) {
        score += 5
      }

      // Bonus for case match (not just lowercase match)
      if (str[strIndex] === query[queryIndex]) {
        score += 1
      }

      prevMatchIndex = strIndex
      queryIndex++
    }
  }

  // Did we match all query characters?
  const matched = queryIndex === queryLower.length

  return { matched, score, indices }
}

/**
 * Get the filename from a path.
 * @param {string} path
 * @returns {string}
 */
function getFilename(path) {
  const lastSlash = path.lastIndexOf('/')
  return lastSlash === -1 ? path : path.substring(lastSlash + 1)
}

/**
 * Filter a list of file paths by fuzzy matching.
 * @param {string} query - The search query
 * @param {string[]} files - List of file paths
 * @param {{ maxResults?: number }} options
 * @returns {{ item: string, score: number, indices: number[] }[]}
 */
export function fuzzyFilter(query, files, options = {}) {
  const { maxResults = 100 } = options

  if (query === '') {
    return files.slice(0, maxResults).map((item) => ({
      item,
      score: 0,
      indices: [],
    }))
  }

  const results = []

  for (const file of files) {
    // Try matching against the full path
    const pathMatch = fuzzyMatch(query, file)

    // Also try matching against just the filename (often more relevant)
    const filename = getFilename(file)
    const filenameMatch = fuzzyMatch(query, filename)

    // Use the better match, but prefer filename matches
    let bestMatch = pathMatch
    let matchIndices = pathMatch.indices

    if (filenameMatch.matched) {
      // Adjust indices to be relative to full path
      const offset = file.length - filename.length
      const adjustedIndices = filenameMatch.indices.map((i) => i + offset)

      // Filename matches get a bonus
      if (filenameMatch.score + 20 >= pathMatch.score) {
        bestMatch = { ...filenameMatch, score: filenameMatch.score + 20 }
        matchIndices = adjustedIndices
      }
    }

    if (bestMatch.matched) {
      results.push({
        item: file,
        score: bestMatch.score,
        indices: matchIndices,
      })
    }
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score)

  return results.slice(0, maxResults)
}
