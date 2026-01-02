import { marked } from 'marked'
import { createHighlighter } from 'shiki'
import { readdir, stat } from 'node:fs/promises'
import { join, dirname, relative, basename, extname } from 'node:path'
import matter from 'gray-matter'

// Singleton highlighter instance
let highlighterPromise = null

/**
 * Get or create the Shiki highlighter instance.
 * @returns {Promise<import('shiki').Highlighter>}
 */
async function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark'],
      langs: ['javascript', 'typescript', 'python', 'bash', 'json', 'html', 'css', 'markdown', 'yaml', 'rust', 'go', 'java', 'c', 'cpp', 'dockerfile', 'shell', 'sql', 'ruby', 'php'],
    })
  }
  return highlighterPromise
}

/**
 * Highlight code with Shiki.
 * @param {string} code - The code to highlight
 * @param {string} lang - The language identifier
 * @returns {Promise<string>} - The highlighted HTML
 */
export async function highlightCode(code, lang) {
  const highlighter = await getHighlighter()

  // Check if the language is supported
  const loadedLangs = highlighter.getLoadedLanguages()
  const langToUse = loadedLangs.includes(lang) ? lang : 'text'

  try {
    return highlighter.codeToHtml(code, {
      lang: langToUse,
      theme: 'github-dark',
    })
  } catch {
    // Fall back to plain text if highlighting fails
    return `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`
  }
}

/**
 * Escape HTML special characters.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Parse YAML frontmatter from markdown content.
 * @param {string} markdown - The markdown content with possible frontmatter
 * @returns {{data: object, content: string}} - Parsed frontmatter data and remaining content
 */
export function parseFrontmatter(markdown) {
  const parsed = matter(markdown)
  return {
    data: parsed.data,
    content: parsed.content,
  }
}

/**
 * Format a frontmatter value for display.
 * @param {any} value - The value to format
 * @returns {string} - Formatted and HTML-escaped string
 */
function formatFrontmatterValue(value) {
  if (value instanceof Date) {
    return escapeHtml(value.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }))
  }
  if (Array.isArray(value)) {
    return value.map(v => escapeHtml(String(v))).join(', ')
  }
  if (typeof value === 'object' && value !== null) {
    return escapeHtml(JSON.stringify(value))
  }
  return escapeHtml(String(value))
}

/**
 * Render frontmatter data as HTML.
 * @param {object} data - The frontmatter data object
 * @returns {string} - HTML representation of the frontmatter
 */
function renderFrontmatterHtml(data) {
  if (!data || Object.keys(data).length === 0) {
    return ''
  }

  const rows = Object.entries(data).map(([key, value]) => {
    return `<tr><th>${escapeHtml(key)}</th><td>${formatFrontmatterValue(value)}</td></tr>`
  }).join('\n')

  return `<div class="frontmatter">
<table>
${rows}
</table>
</div>`
}

/**
 * Recursively find all markdown files in a directory.
 * @param {string} dir - Directory to search
 * @param {string} rootPath - Root path for relative path calculation
 * @returns {Promise<Array<{path: string, relativePath: string}>>}
 */
async function findMarkdownFiles(dir, rootPath) {
  const results = []

  try {
    const entries = await readdir(dir, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = join(dir, entry.name)

      if (entry.isDirectory()) {
        const subResults = await findMarkdownFiles(fullPath, rootPath)
        results.push(...subResults)
      } else if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') {
        results.push({
          path: fullPath,
          relativePath: relative(rootPath, fullPath),
          name: basename(entry.name, '.md'),
        })
      }
    }
  } catch {
    // Directory not accessible, return empty results
  }

  return results
}

/**
 * Resolve a wikilink to a relative file path.
 * Uses Obsidian-style shortest path resolution.
 *
 * @param {string} linkTarget - The wikilink target (e.g., "setup" or "setup.md")
 * @param {object} options - Resolution options
 * @param {string} options.currentFilePath - Absolute path of the current file
 * @param {string} options.rootPath - Root path of the file tree
 * @returns {Promise<string|null>} - Relative path to the target file, or null if not found
 */
export async function resolveWikilink(linkTarget, options) {
  const { currentFilePath, rootPath } = options

  // Normalize the link target (remove .md extension if present)
  const targetName = linkTarget.endsWith('.md')
    ? basename(linkTarget, '.md')
    : linkTarget

  // Find all markdown files in the root
  const allFiles = await findMarkdownFiles(rootPath, rootPath)

  // Filter to files matching the target name
  const matches = allFiles.filter((file) => file.name === targetName)

  if (matches.length === 0) {
    return null
  }

  const currentDir = dirname(currentFilePath)

  // Sort matches by:
  // 1. Files in the same directory first
  // 2. Then by path depth (shortest path)
  // 3. Then alphabetically
  matches.sort((a, b) => {
    const aDir = dirname(a.path)
    const bDir = dirname(b.path)

    // Same directory as current file gets priority
    const aInSameDir = aDir === currentDir
    const bInSameDir = bDir === currentDir

    if (aInSameDir && !bInSameDir) return -1
    if (!aInSameDir && bInSameDir) return 1

    // Sort by path depth (fewer segments = closer to root)
    const aDepth = a.relativePath.split('/').length
    const bDepth = b.relativePath.split('/').length

    if (aDepth !== bDepth) return aDepth - bDepth

    // Alphabetically as tiebreaker
    return a.relativePath.localeCompare(b.relativePath)
  })

  // Return relative path from current file to target
  const targetPath = matches[0].path
  const relPath = relative(currentDir, targetPath)

  return relPath
}

/**
 * Process @./path links in text, replacing @./path or @`./path` with placeholders.
 * Skips links inside fenced code blocks and inline code.
 * Returns the processed text and an array of path link info.
 *
 * @param {string} text - Text to process
 * @returns {{text: string, pathlinks: Array<{path: string, isCode: boolean}>, placeholder: string}}
 */
function extractPathlinks(text) {
  const pathlinks = []
  const placeholder = '\x00PATHLINK\x00'

  // First, protect fenced code blocks by replacing them temporarily
  // Note: We protect fenced blocks but NOT inline code like `code`,
  // because @`./path` uses backticks intentionally
  const codeBlockPlaceholder = '\x00PATHLINK_CODEBLOCK\x00'
  const codeBlocks = []
  const fencedCodeBlockRegex = /```[\s\S]*?```/g

  let protectedText = text.replace(fencedCodeBlockRegex, (match) => {
    const index = codeBlocks.length
    codeBlocks.push(match)
    return `${codeBlockPlaceholder}${index}${codeBlockPlaceholder}`
  })

  // Match @`./path` (code-styled path link) - must come before plain @./path
  const codePathlinkRegex = /@`(\.[^`]+)`/g
  protectedText = protectedText.replace(codePathlinkRegex, (match, path) => {
    const index = pathlinks.length
    pathlinks.push({
      path: path.trim(),
      isCode: true,
    })
    return `${placeholder}${index}${placeholder}`
  })

  // Now protect remaining inline code that wasn't part of @`./path`
  const inlineCodePlaceholder = '\x00PATHLINK_INLINECODE\x00'
  const inlineCodes = []
  const inlineCodeRegex = /`[^`\n]+`/g

  protectedText = protectedText.replace(inlineCodeRegex, (match) => {
    const index = inlineCodes.length
    inlineCodes.push(match)
    return `${inlineCodePlaceholder}${index}${inlineCodePlaceholder}`
  })

  // Match @./path (plain path link)
  // Path ends at whitespace or punctuation that wouldn't be part of a path
  // Allow most characters including < and > which will be escaped in output
  const plainPathlinkRegex = /@(\.[^\s|"'`\[\]()]+)/g
  protectedText = protectedText.replace(plainPathlinkRegex, (match, path) => {
    const index = pathlinks.length
    pathlinks.push({
      path: path.trim(),
      isCode: false,
    })
    return `${placeholder}${index}${placeholder}`
  })

  // Restore inline code
  for (let i = 0; i < inlineCodes.length; i++) {
    protectedText = protectedText.replace(`${inlineCodePlaceholder}${i}${inlineCodePlaceholder}`, inlineCodes[i])
  }

  // Restore fenced code blocks
  for (let i = 0; i < codeBlocks.length; i++) {
    protectedText = protectedText.replace(`${codeBlockPlaceholder}${i}${codeBlockPlaceholder}`, codeBlocks[i])
  }

  return { text: protectedText, pathlinks, placeholder }
}

/**
 * Process wikilinks in text, replacing [[target]] or [[target|display]] with placeholders.
 * Skips wikilinks inside fenced code blocks.
 * Returns the processed text and an array of wikilink info for async resolution.
 *
 * @param {string} text - Text to process
 * @returns {{text: string, wikilinks: Array<{target: string, display: string}>}}
 */
function extractWikilinks(text) {
  const wikilinks = []
  // Use a placeholder that won't be interpreted as markdown formatting
  const placeholder = '\x00WIKILINK\x00'

  // First, protect fenced code blocks by replacing them temporarily
  const codeBlockPlaceholder = '\x00CODEBLOCK\x00'
  const codeBlocks = []
  const codeBlockRegex = /```[\s\S]*?```|`[^`\n]+`/g

  let protectedText = text.replace(codeBlockRegex, (match) => {
    const index = codeBlocks.length
    codeBlocks.push(match)
    return `${codeBlockPlaceholder}${index}${codeBlockPlaceholder}`
  })

  // Match [[target]] or [[target|display]]
  const wikilinkRegex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g

  protectedText = protectedText.replace(wikilinkRegex, (match, target, display) => {
    const index = wikilinks.length
    wikilinks.push({
      target: target.trim(),
      display: display ? display.trim() : target.trim(),
    })
    return `${placeholder}${index}${placeholder}`
  })

  // Restore code blocks
  for (let i = 0; i < codeBlocks.length; i++) {
    protectedText = protectedText.replace(`${codeBlockPlaceholder}${i}${codeBlockPlaceholder}`, codeBlocks[i])
  }

  return { text: protectedText, wikilinks, placeholder }
}

/**
 * Render markdown to HTML.
 * @param {string} markdown - The markdown content to render
 * @param {object} options - Rendering options
 * @param {string} options.currentFilePath - Path of the current file (for wikilink resolution)
 * @param {string} options.rootPath - Root path of the file tree (for wikilink resolution)
 * @returns {Promise<string>} - The rendered HTML
 */
export async function renderMarkdown(markdown, options = {}) {
  const { currentFilePath, rootPath } = options

  // Parse frontmatter before processing
  const { data: frontmatterData, content: markdownContent } = parseFrontmatter(markdown)

  // Create a custom renderer for code blocks
  const renderer = new marked.Renderer()

  // Store code blocks for async processing (we'll preserve wikilinks in code blocks)
  const codeBlocks = []
  const codePlaceholder = '___CODE_BLOCK_PLACEHOLDER___'

  renderer.code = function(token) {
    const index = codeBlocks.length
    codeBlocks.push({ code: token.text, lang: token.lang || '' })
    return `${codePlaceholder}${index}${codePlaceholder}`
  }

  // Extract pathlinks before other processing (these work without rootPath)
  const pathlinkData = extractPathlinks(markdownContent)

  // Extract and preserve wikilinks before markdown processing
  // But only if we have the required options for resolution
  let wikilinkData = { text: pathlinkData.text, wikilinks: [], placeholder: '' }
  if (currentFilePath && rootPath) {
    wikilinkData = extractWikilinks(pathlinkData.text)
  }

  // Configure marked for GitHub Flavored Markdown
  const markedOptions = {
    gfm: true,
    breaks: false,
    renderer,
  }

  // First pass: render markdown with placeholders
  let html = await marked.parse(wikilinkData.text, markedOptions)

  // Second pass: process code blocks and replace placeholders
  for (let i = 0; i < codeBlocks.length; i++) {
    const { code, lang } = codeBlocks[i]
    let codeHtml

    // Handle diagram languages specially (pass through for client-side rendering)
    if (lang === 'mermaid') {
      codeHtml = `<pre class="mermaid">${escapeHtml(code)}</pre>`
    } else if (lang === 'graphviz' || lang === 'dot') {
      codeHtml = `<pre class="graphviz">${escapeHtml(code)}</pre>`
    } else {
      // Regular code block - apply syntax highlighting
      codeHtml = await highlightCode(code, lang)
    }

    html = html.replace(`<p>${codePlaceholder}${i}${codePlaceholder}</p>`, codeHtml)
    html = html.replace(`${codePlaceholder}${i}${codePlaceholder}`, codeHtml)
  }

  // Third pass: resolve wikilinks and replace placeholders
  if (currentFilePath && rootPath && wikilinkData.wikilinks.length > 0) {
    for (let i = 0; i < wikilinkData.wikilinks.length; i++) {
      const { target, display } = wikilinkData.wikilinks[i]
      const resolvedPath = await resolveWikilink(target, { currentFilePath, rootPath })

      let linkHtml
      if (resolvedPath) {
        linkHtml = `<a href="${escapeHtml(resolvedPath)}" class="wikilink">${escapeHtml(display)}</a>`
      } else {
        // Broken link
        linkHtml = `<a href="#" class="wikilink wikilink-broken">${escapeHtml(display)}</a>`
      }

      html = html.replace(`${wikilinkData.placeholder}${i}${wikilinkData.placeholder}`, linkHtml)
    }
  }

  // Fourth pass: resolve pathlinks and replace placeholders
  if (pathlinkData.pathlinks.length > 0) {
    for (let i = 0; i < pathlinkData.pathlinks.length; i++) {
      const { path, isCode } = pathlinkData.pathlinks[i]
      // Convert ./path to /path for href
      const href = path.startsWith('./') ? path.slice(1) : '/' + path
      const escapedPath = escapeHtml(path)
      const escapedHref = escapeHtml(href)

      let linkHtml
      if (isCode) {
        linkHtml = `<a href="${escapedHref}" class="pathlink"><code>${escapedPath}</code></a>`
      } else {
        linkHtml = `<a href="${escapedHref}" class="pathlink">${escapedPath}</a>`
      }

      html = html.replace(`${pathlinkData.placeholder}${i}${pathlinkData.placeholder}`, linkHtml)
    }
  }

  // Prepend frontmatter HTML if present
  const frontmatterHtml = renderFrontmatterHtml(frontmatterData)
  if (frontmatterHtml) {
    html = frontmatterHtml + '\n' + html
  }

  return html
}
