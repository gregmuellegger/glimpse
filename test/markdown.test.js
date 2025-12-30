import { describe, it, expect } from 'vitest'
import { renderMarkdown, parseFrontmatter } from '../src/server/markdown.js'

describe('renderMarkdown', () => {
  describe('basic markdown to HTML', () => {
    it('converts a heading to HTML', async () => {
      const result = await renderMarkdown('# Hello World')
      expect(result).toContain('<h1>Hello World</h1>')
    })

    it('converts paragraphs to HTML', async () => {
      const result = await renderMarkdown('This is a paragraph.')
      expect(result).toContain('<p>This is a paragraph.</p>')
    })

    it('converts bold text', async () => {
      const result = await renderMarkdown('**bold text**')
      expect(result).toContain('<strong>bold text</strong>')
    })

    it('converts italic text', async () => {
      const result = await renderMarkdown('*italic text*')
      expect(result).toContain('<em>italic text</em>')
    })

    it('converts links', async () => {
      const result = await renderMarkdown('[link text](https://example.com)')
      expect(result).toContain('<a href="https://example.com">link text</a>')
    })

    it('converts unordered lists', async () => {
      const result = await renderMarkdown('- item 1\n- item 2')
      expect(result).toContain('<ul>')
      expect(result).toContain('<li>item 1</li>')
      expect(result).toContain('<li>item 2</li>')
    })

    it('converts ordered lists', async () => {
      const result = await renderMarkdown('1. first\n2. second')
      expect(result).toContain('<ol>')
      expect(result).toContain('<li>first</li>')
      expect(result).toContain('<li>second</li>')
    })

    it('converts blockquotes', async () => {
      const result = await renderMarkdown('> quoted text')
      expect(result).toContain('<blockquote>')
      expect(result).toContain('quoted text')
    })

    it('converts inline code', async () => {
      const result = await renderMarkdown('use `const x = 1`')
      expect(result).toContain('<code>const x = 1</code>')
    })
  })

  describe('GitHub Flavored Markdown', () => {
    it('converts tables', async () => {
      const markdown = `| Header 1 | Header 2 |
| -------- | -------- |
| Cell 1   | Cell 2   |`
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<table>')
      expect(result).toContain('<th>Header 1</th>')
      expect(result).toContain('<td>Cell 1</td>')
    })

    it('converts strikethrough text', async () => {
      const result = await renderMarkdown('~~deleted~~')
      expect(result).toContain('<del>deleted</del>')
    })

    it('converts task lists', async () => {
      const markdown = `- [ ] unchecked
- [x] checked`
      const result = await renderMarkdown(markdown)
      expect(result).toContain('type="checkbox"')
      expect(result).toMatch(/checked.*disabled/s) // checked item has checked attribute
    })

    it('autolinks URLs', async () => {
      const result = await renderMarkdown('Visit https://example.com for more')
      expect(result).toContain('<a href="https://example.com">')
    })
  })

  describe('syntax highlighting with Shiki', () => {
    it('applies syntax highlighting to JavaScript code blocks', async () => {
      const markdown = '```javascript\nconst x = 1;\n```'
      const result = await renderMarkdown(markdown)
      // Shiki wraps code in <pre> with shiki class and uses <span> for tokens
      expect(result).toContain('<pre')
      expect(result).toContain('shiki')
      expect(result).toContain('<span')
    })

    it('applies syntax highlighting to Python code blocks', async () => {
      const markdown = '```python\ndef hello():\n    print("hi")\n```'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<pre')
      expect(result).toContain('shiki')
    })

    it('handles code blocks without language specification', async () => {
      const markdown = '```\nplain text\n```'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<pre')
      expect(result).toContain('plain text')
    })

    it('handles code blocks with unknown language gracefully', async () => {
      const markdown = '```unknownlang\nsome code\n```'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<pre')
      expect(result).toContain('some code')
    })

    it('preserves code content accurately', async () => {
      const markdown = '```javascript\nfunction add(a, b) {\n  return a + b;\n}\n```'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('function')
      expect(result).toContain('add')
      expect(result).toContain('return')
    })
  })

  describe('diagram block pass-through', () => {
    describe('mermaid blocks', () => {
      it('outputs mermaid blocks as pre.mermaid for client-side rendering', async () => {
        const markdown = '```mermaid\ngraph TD\n  A --> B\n```'
        const result = await renderMarkdown(markdown)
        expect(result).toContain('<pre class="mermaid">')
        expect(result).toContain('graph TD')
        // Content is HTML-escaped but will be decoded by browser for mermaid.js
        expect(result).toContain('A --&gt; B')
        // Should NOT have Shiki highlighting
        expect(result).not.toContain('shiki')
      })

      it('preserves mermaid diagram content (HTML-escaped for browser decoding)', async () => {
        const mermaidDiagram = `sequenceDiagram
  Alice->>Bob: Hello Bob
  Bob-->>Alice: Hi Alice`
        const markdown = '```mermaid\n' + mermaidDiagram + '\n```'
        const result = await renderMarkdown(markdown)
        expect(result).toContain('sequenceDiagram')
        // >> is escaped to &gt;&gt; but browser decodes it for mermaid.js
        expect(result).toContain('Alice-&gt;&gt;Bob: Hello Bob')
      })

      it('escapes HTML in mermaid content', async () => {
        const markdown = '```mermaid\ngraph TD\n  A["<script>alert(1)</script>"] --> B\n```'
        const result = await renderMarkdown(markdown)
        expect(result).not.toContain('<script>')
        expect(result).toContain('&lt;script&gt;')
      })
    })

    describe('graphviz blocks', () => {
      it('outputs graphviz blocks as pre.graphviz for client-side rendering', async () => {
        const markdown = '```graphviz\ndigraph G {\n  A -> B\n}\n```'
        const result = await renderMarkdown(markdown)
        expect(result).toContain('<pre class="graphviz">')
        expect(result).toContain('digraph G')
        // Content is HTML-escaped but will be decoded by browser for viz.js
        expect(result).toContain('A -&gt; B')
        // Should NOT have Shiki highlighting
        expect(result).not.toContain('shiki')
      })

      it('outputs dot blocks as pre.graphviz for client-side rendering', async () => {
        const markdown = '```dot\ndigraph G {\n  A -> B\n}\n```'
        const result = await renderMarkdown(markdown)
        expect(result).toContain('<pre class="graphviz">')
        expect(result).toContain('digraph G')
      })

      it('preserves graphviz diagram content (HTML-escaped for browser decoding)', async () => {
        const dotDiagram = `digraph G {
  rankdir=LR
  node [shape=box]
  A -> B -> C
}`
        const markdown = '```graphviz\n' + dotDiagram + '\n```'
        const result = await renderMarkdown(markdown)
        expect(result).toContain('rankdir=LR')
        expect(result).toContain('node [shape=box]')
      })

      it('escapes HTML in graphviz content', async () => {
        const markdown = '```graphviz\ndigraph G {\n  A [label="<b>Bold</b>"]\n}\n```'
        const result = await renderMarkdown(markdown)
        expect(result).not.toContain('<b>Bold</b>')
        expect(result).toContain('&lt;b&gt;Bold&lt;/b&gt;')
      })
    })
  })

  describe('YAML frontmatter', () => {
    describe('parseFrontmatter', () => {
      it('extracts frontmatter data and content from markdown', () => {
        const markdown = `---
title: My Document
author: John Doe
---

# Content starts here`
        const result = parseFrontmatter(markdown)
        expect(result.data).toEqual({ title: 'My Document', author: 'John Doe' })
        expect(result.content.trim()).toBe('# Content starts here')
      })

      it('returns empty data when no frontmatter present', () => {
        const markdown = '# Just a heading\n\nSome content'
        const result = parseFrontmatter(markdown)
        expect(result.data).toEqual({})
        expect(result.content).toBe(markdown)
      })

      it('handles complex frontmatter values', () => {
        const markdown = `---
title: Test Doc
date: 2024-01-15
tags:
  - documentation
  - guide
nested:
  key: value
---

Content`
        const result = parseFrontmatter(markdown)
        expect(result.data.title).toBe('Test Doc')
        expect(result.data.date).toBeInstanceOf(Date)
        expect(result.data.tags).toEqual(['documentation', 'guide'])
        expect(result.data.nested).toEqual({ key: 'value' })
      })

      it('handles empty frontmatter', () => {
        const markdown = `---
---

Content here`
        const result = parseFrontmatter(markdown)
        expect(result.data).toEqual({})
        expect(result.content.trim()).toBe('Content here')
      })
    })

    describe('renderMarkdown with frontmatter', () => {
      it('renders frontmatter as an HTML table with key-value pairs', async () => {
        const markdown = `---
title: My Document
author: John Doe
---

# Hello World`
        const result = await renderMarkdown(markdown)
        // Should contain frontmatter display
        expect(result).toContain('class="frontmatter"')
        // Should be rendered as a table with th for keys and td for values
        expect(result).toContain('<table>')
        expect(result).toContain('</table>')
        expect(result).toContain('<tr><th>title</th><td>My Document</td></tr>')
        expect(result).toContain('<tr><th>author</th><td>John Doe</td></tr>')
        // Should contain the rendered markdown content
        expect(result).toContain('<h1>Hello World</h1>')
        // Frontmatter section should appear before the content
        const frontmatterPos = result.indexOf('class="frontmatter"')
        const contentPos = result.indexOf('<h1>Hello World</h1>')
        expect(frontmatterPos).toBeLessThan(contentPos)
      })

      it('renders markdown normally when no frontmatter present', async () => {
        const markdown = '# Just a heading'
        const result = await renderMarkdown(markdown)
        expect(result).not.toContain('class="frontmatter"')
        expect(result).toContain('<h1>Just a heading</h1>')
      })

      it('renders array values as comma-separated list', async () => {
        const markdown = `---
tags: [one, two, three]
---

Content`
        const result = await renderMarkdown(markdown)
        expect(result).toContain('tags')
        expect(result).toContain('one')
        expect(result).toContain('two')
        expect(result).toContain('three')
      })

      it('escapes HTML in frontmatter values', async () => {
        const markdown = `---
title: <script>alert('xss')</script>
---

Content`
        const result = await renderMarkdown(markdown)
        expect(result).not.toContain('<script>')
        expect(result).toContain('&lt;script&gt;')
      })

      it('formats date values readably', async () => {
        const markdown = `---
date: 2024-01-15
---

Content`
        const result = await renderMarkdown(markdown)
        expect(result).toContain('date')
        // Date should be formatted, not raw ISO string
        expect(result).toMatch(/2024|Jan|January|01/)
      })
    })
  })

  describe('@./path relative path links', () => {
    it('converts @./path to a clickable link', async () => {
      const markdown = 'See @./docs/setup.md for details.'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/docs/setup.md" class="pathlink">./docs/setup.md</a>')
    })

    it('converts @`./path` to a clickable link with code formatting', async () => {
      const markdown = 'Check @`./src/index.js` for the entry point.'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/src/index.js" class="pathlink"><code>./src/index.js</code></a>')
    })

    it('handles multiple @./path links in the same line', async () => {
      const markdown = 'Compare @./file1.md and @./file2.md'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/file1.md" class="pathlink">./file1.md</a>')
      expect(result).toContain('<a href="/file2.md" class="pathlink">./file2.md</a>')
    })

    it('handles @./path links with nested directories', async () => {
      const markdown = 'See @./deep/nested/path/file.txt'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/deep/nested/path/file.txt" class="pathlink">./deep/nested/path/file.txt</a>')
    })

    it('does not convert @ without ./ prefix', async () => {
      const markdown = 'Contact @username for help.'
      const result = await renderMarkdown(markdown)
      expect(result).not.toContain('<a href')
      expect(result).toContain('@username')
    })

    it('does not convert @./path inside code blocks', async () => {
      const markdown = '```\n@./docs/setup.md\n```'
      const result = await renderMarkdown(markdown)
      // Should not have the pathlink class (meaning it wasn't converted)
      expect(result).not.toContain('class="pathlink"')
    })

    it('does not convert @./path inside inline code', async () => {
      const markdown = 'Use `@./docs/setup.md` syntax'
      const result = await renderMarkdown(markdown)
      // The @ inside inline code should not be converted to a link
      // It should remain as code content
      expect(result).toContain('<code>@./docs/setup.md</code>')
      expect(result).not.toContain('class="pathlink"')
    })

    it('escapes HTML in path names', async () => {
      const markdown = 'See @./docs/<script>.md'
      const result = await renderMarkdown(markdown)
      expect(result).not.toContain('<script>')
      expect(result).toContain('&lt;script&gt;')
    })

    it('handles @./path at the beginning of a line', async () => {
      const markdown = '@./README.md has instructions'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/README.md" class="pathlink">./README.md</a>')
    })

    it('handles @./path at the end of a line', async () => {
      const markdown = 'Documentation is in @./docs/guide.md'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/docs/guide.md" class="pathlink">./docs/guide.md</a>')
    })

    it('handles mixed @./path and @`./path` links', async () => {
      const markdown = 'See @./docs/overview.md and @`./src/main.js`'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/docs/overview.md" class="pathlink">./docs/overview.md</a>')
      expect(result).toContain('<a href="/src/main.js" class="pathlink"><code>./src/main.js</code></a>')
    })

    it('handles paths with various file extensions', async () => {
      const markdown = '@./config.json and @./styles.css and @./script.ts'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/config.json" class="pathlink">./config.json</a>')
      expect(result).toContain('<a href="/styles.css" class="pathlink">./styles.css</a>')
      expect(result).toContain('<a href="/script.ts" class="pathlink">./script.ts</a>')
    })

    it('handles paths without file extension (directories)', async () => {
      const markdown = 'See @./docs/api for the API documentation'
      const result = await renderMarkdown(markdown)
      expect(result).toContain('<a href="/docs/api" class="pathlink">./docs/api</a>')
    })
  })
})
