---
title: System Architecture
type: diagram
---

# Architecture Diagrams

## System Overview

```mermaid
graph TB
    subgraph Client
        Browser[Browser]
        Preact[Preact UI]
        WS[WebSocket Client]
    end

    subgraph Server
        Hono[Hono Server]
        Watcher[File Watcher]
        Renderer[Markdown Renderer]
        Search[Ripgrep Search]
    end

    subgraph FileSystem
        MD[Markdown Files]
        Code[Code Files]
        Assets[Images/PDFs]
    end

    Browser --> Preact
    Preact --> Hono
    WS <--> Watcher
    Hono --> Renderer
    Hono --> Search
    Renderer --> MD
    Hono --> Code
    Hono --> Assets
    Watcher --> FileSystem
```

## Request Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    participant R as Renderer
    participant F as FileSystem

    B->>S: GET /docs/readme.md
    S->>F: Read file
    F-->>S: File content
    S->>R: Render markdown
    R-->>S: HTML
    S-->>B: Rendered page

    Note over B,S: File changes...

    S->>B: WebSocket: {type: "change"}
    B->>S: GET /docs/readme.md
    S-->>B: Updated content
```

## Component Diagram

```mermaid
classDiagram
    class Server {
        +rootPath: string
        +port: number
        +start()
        +close()
    }

    class FileWatcher {
        +watch()
        +on(event, callback)
    }

    class MarkdownRenderer {
        +render(content)
        +highlightCode(code, lang)
    }

    class ThemeManager {
        +themes: Theme[]
        +current: Theme
        +toggle()
    }

    Server --> FileWatcher
    Server --> MarkdownRenderer
    ThemeManager --> Server
```

## State Machine

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Loading: Request file
    Loading --> Rendering: File loaded
    Rendering --> Displayed: Render complete
    Displayed --> Idle: User navigates
    Displayed --> Updating: File changed
    Updating --> Displayed: Re-render
```

---

See also: [[flowchart]] | [[README]]
