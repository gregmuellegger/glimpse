import { marked } from 'marked'
import { createHighlighter } from 'shiki'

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
      langs: ['javascript', 'typescript', 'python', 'bash', 'json', 'html', 'css', 'markdown', 'yaml', 'rust', 'go', 'java', 'c', 'cpp'],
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
async function highlightCode(code, lang) {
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
 * Render markdown to HTML.
 * @param {string} markdown - The markdown content to render
 * @param {object} options - Rendering options
 * @param {string} options.currentFilePath - Path of the current file (for wikilink resolution)
 * @param {string} options.rootPath - Root path of the file tree (for wikilink resolution)
 * @returns {Promise<string>} - The rendered HTML
 */
export async function renderMarkdown(markdown, options = {}) {
  // Create a custom renderer for code blocks
  const renderer = new marked.Renderer()

  // Store code blocks for async processing
  const codeBlocks = []
  const codePlaceholder = '___CODE_BLOCK_PLACEHOLDER___'

  renderer.code = function(token) {
    const index = codeBlocks.length
    codeBlocks.push({ code: token.text, lang: token.lang || '' })
    return `${codePlaceholder}${index}${codePlaceholder}`
  }

  // Configure marked for GitHub Flavored Markdown
  const markedOptions = {
    gfm: true,
    breaks: false,
    renderer,
  }

  // First pass: render markdown with placeholders for code blocks
  let html = await marked.parse(markdown, markedOptions)

  // Second pass: highlight code blocks and replace placeholders
  for (let i = 0; i < codeBlocks.length; i++) {
    const { code, lang } = codeBlocks[i]
    const highlighted = await highlightCode(code, lang)
    html = html.replace(`<p>${codePlaceholder}${i}${codePlaceholder}</p>`, highlighted)
    html = html.replace(`${codePlaceholder}${i}${codePlaceholder}`, highlighted)
  }

  return html
}
