import { marked } from 'marked'

// Configure marked for GitHub Flavored Markdown
marked.setOptions({
  gfm: true,
  breaks: false,
})

/**
 * Render markdown to HTML.
 * @param {string} markdown - The markdown content to render
 * @param {object} options - Rendering options
 * @param {string} options.currentFilePath - Path of the current file (for wikilink resolution)
 * @param {string} options.rootPath - Root path of the file tree (for wikilink resolution)
 * @returns {Promise<string>} - The rendered HTML
 */
export async function renderMarkdown(markdown, options = {}) {
  const html = await marked.parse(markdown)
  return html
}
