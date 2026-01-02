---
title: Flowcharts & Graphs
type: diagram
---

# Flowcharts & Graphs

## Mermaid Flowchart

```mermaid
flowchart LR
    A[Start] --> B{Is it markdown?}
    B -->|Yes| C[Parse with remark]
    B -->|No| D{Is it code?}
    C --> E[Highlight code blocks]
    E --> F[Resolve wikilinks]
    F --> G[Render diagrams]
    G --> H[Wrap in template]
    D -->|Yes| I[Syntax highlight]
    D -->|No| J[Serve as-is]
    I --> H
    J --> K[End]
    H --> K
```

## Graphviz Diagram

```graphviz
digraph G {
    rankdir=LR;
    node [shape=box, style=rounded];

    request [label="HTTP Request"];
    router [label="Router"];
    static [label="Static Files"];
    markdown [label="Markdown\nRenderer"];
    code [label="Code\nHighlighter"];
    response [label="HTTP Response"];

    request -> router;
    router -> static [label=".html/.css"];
    router -> markdown [label=".md"];
    router -> code [label=".js/.py/..."];
    static -> response;
    markdown -> response;
    code -> response;
}
```

## Pie Chart

```mermaid
pie title File Types in Project
    "Markdown" : 45
    "JavaScript" : 30
    "CSS" : 10
    "Config" : 15
```

## Gantt Chart

```mermaid
gantt
    title Glimpse Development
    dateFormat  YYYY-MM-DD
    section Core
    Server Setup       :done, 2024-01-01, 3d
    Markdown Render    :done, 2024-01-04, 4d
    section UI
    File Tree          :done, 2024-01-08, 3d
    Theme System       :done, 2024-01-11, 2d
    section Features
    Live Reload        :done, 2024-01-13, 2d
    Search             :done, 2024-01-15, 3d
```

## Entity Relationship

```mermaid
erDiagram
    FILE ||--o{ WIKILINK : contains
    FILE {
        string path
        string content
        date modified
    }
    WIKILINK {
        string target
        int position
    }
    FILE ||--o{ CODE_BLOCK : contains
    CODE_BLOCK {
        string language
        string content
    }
```

---

Back to [[architecture]] | [[README]]
