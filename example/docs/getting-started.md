---
title: Getting Started
difficulty: beginner
time: 5 minutes
---

# Getting Started with Glimpse

## Installation

```bash
npm install -g glimpse
```

## Basic Usage

```bash
# View current directory
glimpse

# View specific directory
glimpse /path/to/docs

# Custom port
glimpse --port 8080
```

## Your First View

1. Navigate to your project directory
2. Run `glimpse`
3. Open http://localhost:5050
4. Start browsing!

## Next Steps

- Read about all [[features]]
- Check the [[api-reference]]
- See @./getting-started.md for this file's source

## Code Example

Here's how to use Glimpse programmatically:

```javascript
import { createServer } from 'glimpse';

const { start } = createServer({
  rootPath: './docs',
  port: 3000
});

await start();
console.log('Glimpse running at http://localhost:3000');
```

Back to [[README]]
