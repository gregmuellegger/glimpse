/**
 * Content renderer component.
 * Switches between different renderers based on contentType from the API response.
 */

/**
 * Supported renderer types.
 */
export const RENDERER_TYPES = {
  MARKDOWN: 'markdown',
  CODE: 'code',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  PDF: 'pdf',
  HTML: 'html',
  DIRECTORY: 'directory',
  ERROR: 'error',
}

/**
 * Get the renderer type for content.
 * @param {object | null | undefined} content - Content object from API
 * @returns {string | null} - Renderer type or null if unknown/invalid
 */
export function getRendererType(content) {
  if (!content || !content.contentType) {
    return null
  }

  const validTypes = Object.values(RENDERER_TYPES)
  if (validTypes.includes(content.contentType)) {
    return content.contentType
  }

  return null
}

/**
 * Renders markdown content (pre-rendered HTML from server).
 */
function MarkdownContent({ html }) {
  return (
    <div
      class="glimpse-content"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/**
 * Renders code content with syntax highlighting.
 * Uses pre-highlighted HTML from the server (Shiki).
 */
function CodeContent({ html, content, language }) {
  // Prefer pre-highlighted HTML from server
  if (html) {
    return (
      <div
        class="code-viewer"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }

  // Fallback to raw content if no HTML provided
  return (
    <div class="code-viewer">
      <pre>
        <code class={`language-${language}`}>{content}</code>
      </pre>
    </div>
  )
}

/**
 * Renders image content.
 */
function ImageContent({ src }) {
  return (
    <div class="media-viewer image-viewer">
      <img src={src} alt="" style={{ maxWidth: '100%', height: 'auto' }} />
    </div>
  )
}

/**
 * Renders video content with native HTML5 video player.
 */
function VideoContent({ src }) {
  return (
    <div class="media-viewer video-viewer">
      <video controls style={{ maxWidth: '100%', height: 'auto' }}>
        <source src={src} />
        Your browser does not support the video tag.
      </video>
    </div>
  )
}

/**
 * Renders audio content with native HTML5 audio player.
 */
function AudioContent({ src }) {
  return (
    <div class="media-viewer audio-viewer">
      <audio controls>
        <source src={src} />
        Your browser does not support the audio tag.
      </audio>
    </div>
  )
}

/**
 * Renders PDF content using browser's built-in PDF viewer.
 */
function PdfContent({ src }) {
  return (
    <div class="media-viewer pdf-viewer full-width">
      <iframe
        src={src}
        title="PDF viewer"
      />
    </div>
  )
}

/**
 * Renders raw HTML content.
 */
function HtmlContent({ content }) {
  return (
    <div
      class="html-viewer"
      dangerouslySetInnerHTML={{ __html: content }}
    />
  )
}

/**
 * Renders directory listing with optional README.
 */
function DirectoryContent({ files, readme, onFileClick }) {
  return (
    <div class="directory-viewer">
      <ul class="directory-list">
        {(files || []).map((file) => (
          <li key={file}>
            <a
              href="#"
              class="directory-item"
              onClick={(e) => {
                e.preventDefault()
                if (onFileClick) {
                  onFileClick(file)
                }
              }}
            >
              {file}
            </a>
          </li>
        ))}
      </ul>
      {readme && (
        <div
          class="directory-readme glimpse-content"
          dangerouslySetInnerHTML={{ __html: readme }}
        />
      )}
    </div>
  )
}

/**
 * Renders error message.
 */
function ErrorContent({ message, status }) {
  return (
    <div class="error-viewer">
      <h1>Error {status}</h1>
      <p>{message}</p>
    </div>
  )
}

/**
 * Main Content component.
 * Switches renderer based on content.contentType.
 * @param {{ content: object | null | undefined, onFileClick?: (path: string) => void }} props
 */
export function Content({ content, onFileClick }) {
  const rendererType = getRendererType(content)

  if (!rendererType) {
    return null
  }

  switch (rendererType) {
    case RENDERER_TYPES.MARKDOWN:
      return <MarkdownContent html={content.html} />

    case RENDERER_TYPES.CODE:
      return <CodeContent html={content.html} content={content.content} language={content.language} />

    case RENDERER_TYPES.IMAGE:
      return <ImageContent src={content.src} />

    case RENDERER_TYPES.VIDEO:
      return <VideoContent src={content.src} />

    case RENDERER_TYPES.AUDIO:
      return <AudioContent src={content.src} />

    case RENDERER_TYPES.PDF:
      return <PdfContent src={content.src} />

    case RENDERER_TYPES.HTML:
      return <HtmlContent content={content.content} />

    case RENDERER_TYPES.DIRECTORY:
      return (
        <DirectoryContent
          files={content.files}
          readme={content.readme}
          onFileClick={onFileClick}
        />
      )

    case RENDERER_TYPES.ERROR:
      return <ErrorContent message={content.message} status={content.status} />

    default:
      return null
  }
}
