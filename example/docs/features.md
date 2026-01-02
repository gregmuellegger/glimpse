---
title: Features
category: documentation
highlights:
  - Markdown rendering
  - Live reload
  - Theming
---

# Glimpse Features

## Markdown Rendering

### GitHub Flavored Markdown

Full GFM support including:

- **Bold** and *italic* text
- ~~Strikethrough~~
- [Links](https://example.com)
- `inline code`

### Syntax Highlighting

Powered by Shiki with beautiful themes:

```python
def fibonacci(n: int) -> int:
    """Calculate the nth Fibonacci number."""
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)
```

```rust
fn main() {
    println!("Hello from Rust!");
    let numbers: Vec<i32> = (1..=10).collect();
    println!("{:?}", numbers);
}
```

```go
package main

import "fmt"

func main() {
    fmt.Println("Hello from Go!")
}
```

## Diagrams

See [[architecture]] for Mermaid diagrams.

## Wikilinks

Link to other files using `[[page-name]]` syntax:
- [[getting-started]]
- [[api-reference]]

## Path Links

Reference files explicitly:
- @./features.md (this file)
- @`./getting-started.md` (code style)

## Live Reload

Edit any file and watch the browser update automatically!
Scroll position is preserved.

## Theming

Available themes:
1. **Kanagawa Wave** (default dark)
2. **GitHub Light**
3. **GitHub Dark**
4. **Catppuccin Latte** (light)
5. **Catppuccin Frappé**
6. **Catppuccin Macchiato**
7. **Catppuccin Mocha**

## Search

Press `/` or `Ctrl+Shift+F` to search across all files.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+P` | File picker |
| `b` | Toggle sidebar |
| `/` | Search |
| `Esc` | Close modal |

---

Back to [[README]]
