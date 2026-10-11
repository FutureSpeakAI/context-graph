> **This project now lives on in [Agent-Friday](https://github.com/FutureSpeakAI/Agent-Friday), archived 2026-10-11.**

# Context Graph

**Work stream intelligence — cluster context events into work streams, track entities, and generate structured context for AI systems.**

Context Graph is a standalone TypeScript engine that organizes raw context events (app focus changes, clipboard activity, git operations, etc.) into meaningful work streams. It extracts entities (files, apps, people, topics, URLs, tools, projects, channels), tracks them across work sessions, and generates structured markdown context for system prompts.

Originally extracted from [Agent Friday](https://github.com/FutureSpeakAI/agent-friday), decoupled for reuse in any application that needs work-context intelligence.

## Features

- **Work Stream Clustering** — Automatically groups events into work sessions based on app/task transitions
- **Entity Extraction** — Pattern-based extraction of 8 entity types from event data
- **Relevance Scoring** — Entities scored by recency, frequency, cross-stream presence, and type weight
- **Context Generation** — Markdown output ready for AI system prompt injection
- **Memory Bounded** — Configurable limits with automatic pruning of old streams and low-relevance entities
- **In-Memory Only** — No persistence, no disk I/O, no database dependencies
- **Zero Dependencies** — Pure TypeScript, no runtime dependencies

## Entity Types

| Type | Description | Extracted From |
|------|-------------|----------------|
| `file` | File paths and filenames | Window titles, git events, clipboard, screen text |
| `app` | Application names | Ambient focus events, notifications |
| `person` | People mentioned | Communication events, calendar attendees |
| `topic` | Keywords and phrases | Window titles, user input, short text |
| `url` | URLs and domains | Any text content |
| `tool` | Tool/command names | Tool invocation events |
| `project` | Project names | Window titles (editor patterns), git repo/branch |
| `channel` | Communication channels | Slack channels, email threads |

## Quick Start

```typescript
import { ContextGraph, type ContextEvent } from 'context-graph';

const graph = new ContextGraph();

// Push events as they occur
graph.processEvent({
  type: 'ambient',
  timestamp: Date.now(),
  data: {
    activeApp: 'VS Code',
    windowTitle: 'context-graph.ts — context-graph — VS Code',
    inferredTask: 'coding',
  },
});

graph.processEvent({
  type: 'git',
  timestamp: Date.now(),
  summary: 'Committed 3 files to main',
  data: {
    repo: 'context-graph',
    branch: 'main',
    files: ['src/context-graph.ts', 'src/types.ts', 'src/index.ts'],
  },
});

graph.processEvent({
  type: 'tool-invoke',
  timestamp: Date.now(),
  data: { toolName: 'file-search' },
});

// Get structured context for AI prompts
console.log(graph.getContextString());
// ## Work Context
// - **Active**: Coding VS Code — context-graph (0 min, 3 events)
//   Coding in VS Code — files: context-graph.ts, types.ts — tools: file-search
//   Entities: app:VS Code, project:context-graph, file:src/context-graph.ts, ...

// Get compact context
console.log(graph.getPromptContext());
// [WORK] stream: Coding VS Code — context-graph | entities: VS Code, context-graph, src/context-graph.ts

// Query entities
const files = graph.getEntitiesByType('file');
const topEntities = graph.getTopEntities(10);
const related = graph.getRelatedEntities('project', 'context-graph');

// Get full snapshot
const snapshot = graph.getSnapshot();
console.log(`Streams: ${snapshot.streamCount}, Entities: ${snapshot.entityCount}`);

// Reset when done
graph.reset();
```

## API Reference

### Constructor

```typescript
const graph = new ContextGraph(config?: Partial<ContextGraphConfig>);
```

**ContextGraphConfig** defaults:
| Option | Default | Description |
|--------|---------|-------------|
| `maxWorkStreams` | `50` | Maximum tracked work streams |
| `maxEntitiesPerStream` | `100` | Maximum entities per stream |
| `maxTotalEntities` | `500` | Maximum total entities |
| `streamTimeoutMs` | `1,800,000` (30 min) | Inactivity before stream auto-closes |
| `entityDecayMs` | `7,200,000` (2 hr) | Entity relevance decay window |

### Core Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `processEvent(event)` | `void` | Process a context event |
| `reset()` | `void` | Clear all state |
| `getContextString()` | `string` | Full markdown context for prompts |
| `getPromptContext()` | `string` | Compact context string |
| `getSnapshot()` | `ContextGraphSnapshot` | Full graph snapshot |
| `getStatus()` | `ContextGraphStatus` | Operational status with memory estimate |

### Stream Queries

| Method | Returns | Description |
|--------|---------|-------------|
| `getActiveStream()` | `WorkStream \| null` | Currently active work stream |
| `getStream(id)` | `WorkStream \| null` | Get stream by ID |
| `getRecentStreams(limit?)` | `WorkStream[]` | Recent streams, most recent first |
| `getStreamsByTask(task)` | `WorkStream[]` | Streams filtered by task type |

### Entity Queries

| Method | Returns | Description |
|--------|---------|-------------|
| `getEntity(type, value)` | `EntityRef \| null` | Get a specific entity |
| `getEntitiesByType(type, limit?)` | `EntityRef[]` | All entities of a type |
| `getTopEntities(limit?)` | `EntityRef[]` | Top entities by relevance score |
| `getActiveEntities(windowMs?)` | `EntityRef[]` | Entities seen within time window |
| `getRelatedEntities(type, value, limit?)` | `EntityCluster \| null` | Co-occurring entities |

### Event Types

```typescript
type ContextEventType =
  | 'ambient'         // App/window focus changes
  | 'clipboard'       // Clipboard activity
  | 'notification'    // System notifications
  | 'tool-invoke'     // Tool/command invocations
  | 'user-input'      // User text input
  | 'communication'   // Messages, emails
  | 'git'             // Git operations
  | 'calendar'        // Calendar events
  | 'screen-text';    // OCR/screen text
```

## Entity Relevance Scoring

Entities are ranked by a composite score combining four factors:

| Factor | Weight | Description |
|--------|--------|-------------|
| **Recency** | 40% | Exponential decay with 1-hour half-life |
| **Frequency** | 25% | Log-scale occurrence count, capped at 10 |
| **Cross-stream** | 15% | Bonus for appearing in multiple work streams |
| **Type weight** | 20% | Files (1.0) > Projects (0.95) > Tools (0.9) > Apps (0.85) > People (0.8) > URLs (0.7) > Channels (0.6) > Topics (0.5) |

## Design

- **In-memory only** — No persistence layer, no database, no disk writes
- **Pattern-based extraction** — Entity extraction uses regex patterns, not AI/ML
- **Automatic pruning** — Old streams and low-relevance entities are automatically removed
- **Push-based** — Callers push events via `processEvent()`; no polling or subscriptions needed

## Use Cases

- **AI Assistants** — Inject work context into system prompts for context-aware responses
- **IDE Plugins** — Track which files, tools, and projects the developer is working with
- **Productivity Tools** — Understand work patterns and session transitions
- **Context-Aware Routing** — Route requests based on active work stream and entities

## Origin

Extracted from the Context Graph module (Track III, Phase 2) of [Agent Friday](https://github.com/FutureSpeakAI/agent-friday). The original implementation was tightly coupled to a singleton ContextStream; this standalone version accepts events via a public `processEvent()` method, making it usable in any application.

## License

MIT
