import { describe, it, expect } from 'vitest'
import { renderMarkdown } from '../src/server/markdown.js'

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
})
