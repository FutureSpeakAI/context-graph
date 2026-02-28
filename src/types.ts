/**
 * Context Graph — Type Definitions
 *
 * Defines all types including event types that were previously
 * imported from the coupled context-stream module.
 */

// ── Event Types (decoupled from context-stream) ──────────────────

/** Event types that can be processed by the context graph */
export type ContextEventType =
  | 'ambient'         // App/window focus changes
  | 'clipboard'       // Clipboard activity
  | 'notification'    // System notifications
  | 'tool-invoke'     // Tool/command invocations
  | 'user-input'      // User text input
  | 'communication'   // Messages, emails
  | 'git'             // Git operations
  | 'calendar'        // Calendar events
  | 'screen-text';    // OCR/screen text

/** A context event to be processed by the graph */
export interface ContextEvent {
  type: ContextEventType;
  timestamp: number;
  summary?: string;
  data: Record<string, unknown>;
}

// ── Entity Types ─────────────────────────────────────────────────

export type EntityType =
  | 'file'           // File path or filename
  | 'app'            // Application name
  | 'person'         // Person mention
  | 'topic'          // Inferred topic or keyword
  | 'url'            // URL or domain
  | 'tool'           // Tool name (from tool-invoke events)
  | 'project'        // Project name (from window title, git, etc.)
  | 'channel';       // Communication channel (slack channel, email thread)

export interface EntityRef {
  type: EntityType;
  value: string;                       // The entity itself
  normalizedValue: string;             // Lowercased, trimmed for dedup
  firstSeen: number;
  lastSeen: number;
  occurrences: number;
  sourceStreamIds: string[];           // Which work streams reference this entity
}

// ── Work Stream Types ────────────────────────────────────────────

export interface WorkStream {
  id: string;
  name: string;                        // e.g. "Coding in VS Code — nexus-os"
  task: string;                        // Inferred task: "coding", "browsing", etc.
  app: string;                         // Primary app
  startedAt: number;
  lastActiveAt: number;
  eventCount: number;
  entities: EntityRef[];               // Entities discovered in this stream
  eventTypes: Set<ContextEventType>;   // Event types that appeared
  summary: string;                     // Auto-generated summary
}

// ── Cluster & Snapshot Types ─────────────────────────────────────

export interface EntityCluster {
  entity: EntityRef;
  relatedEntities: EntityRef[];        // Entities that co-occur with this one
  relatedStreams: string[];            // Stream IDs where this entity appears
  strength: number;                    // 0-1 how central this entity is
}

export interface ContextGraphSnapshot {
  activeStream: WorkStream | null;
  recentStreams: WorkStream[];         // Last 10 streams (most recent first)
  topEntities: EntityRef[];            // Top 15 entities by recency × frequency
  activeEntities: EntityRef[];         // Entities seen in last 5 minutes
  streamCount: number;
  entityCount: number;
}

// ── Configuration & Status ───────────────────────────────────────

export interface ContextGraphConfig {
  maxWorkStreams: number;              // Max streams to track (default: 50)
  maxEntitiesPerStream: number;       // Max entities per stream (default: 100)
  maxTotalEntities: number;           // Max total entities (default: 500)
  streamTimeoutMs: number;            // Inactivity before stream auto-closes (default: 30 min)
  entityDecayMs: number;              // Entity relevance decay (default: 2 hours)
}

export interface ContextGraphStatus {
  activeStreamId: string | null;
  streamCount: number;
  entityCount: number;
  totalEventsProcessed: number;
  memoryEstimateKb: number;
}
