import { customType, index, pgTable, uniqueIndex, uuid, text, timestamp, jsonb, integer, bigint } from "drizzle-orm/pg-core";

// Keep the legacy JSON embedding column during the migration. New writes can
// populate this typed pgvector column before retrieval is switched over.
const vector1536 = customType<{ data: number[]; driverData: string }>({
  dataType: () => "vector(1536)",
  toDriver: (value) => JSON.stringify(value),
  fromDriver: (value) => JSON.parse(value) as number[],
});

export const workspace = pgTable("workspace", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  userId: text("user_id"),
  accessKeyHash: text("access_key_hash"),
  widgetKey: text("widget_key").unique(),
  widgetAllowedOrigins: jsonb("widget_allowed_origins").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const source = pgTable("source", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspace.id),
  title: text("title").notNull(),
  kind: text("kind").notNull(), // md | pdf | docx | image | url | draft | file
  rawText: text("raw_text").notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
  status: text("status").notNull().default("ready"), // queued | processing | ready | failed
  originalFilename: text("original_filename"),
  mimeType: text("mime_type"),
  byteSize: bigint("byte_size", { mode: "number" }),
  storageKey: text("storage_key"),
  canonicalUrl: text("canonical_url"),
  contentHash: text("content_hash"),
  extractionMetadata: jsonb("extraction_metadata").$type<Record<string, unknown>>(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  errorCode: text("error_code"),
  errorMessage: text("error_message"),
}, (table) => ({
  workspaceIndex: index("source_workspace_added_idx").on(table.workspaceId, table.addedAt),
  contentHashIndex: index("source_workspace_hash_idx").on(table.workspaceId, table.contentHash),
  storageKeyUnique: uniqueIndex("source_storage_key_unique").on(table.storageKey),
}));

export const chunk = pgTable("chunk", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id")
    .notNull()
    .references(() => source.id),
  ordinal: integer("ordinal").notNull(),
  text: text("text").notNull(),
  embedding: text("embedding"), // Legacy JSON string; remove after vector backfill.
  embeddingVector: vector1536("embedding_vector"),
  anchor: text("anchor"), // citation anchor, e.g. "source.md#L10-L20"
}, (table) => ({
  sourceOrdinalIndex: index("chunk_source_ordinal_idx").on(table.sourceId, table.ordinal),
}));

export const question = pgTable("question", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspace.id),
  text: text("text").notNull(),
  askedAt: timestamp("asked_at", { withTimezone: true }).defaultNow().notNull(),
  channel: text("channel").notNull().default("web"), // web | api | widget
});

export const answer = pgTable("answer", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: uuid("question_id")
    .notNull()
    .references(() => question.id),
  text: text("text").notNull(),
  confidence: integer("confidence").notNull(), // 0-100 confidence in evidence coverage assessment
  citations: jsonb("citations").$type<Array<{ chunkId: string; sourceId: string; sourceTitle?: string; anchor?: string | null; quote: string }>>(),
});

export const gap = pgTable("gap", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: uuid("question_id")
    .notNull()
    .references(() => question.id),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspace.id),
  reason: text("reason").notNull(), // low_confidence | not_covered | weak_retrieval
  status: text("status").notNull().default("open"), // open | drafted | closed
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const draft = pgTable("draft", {
  id: uuid("id").primaryKey().defaultRandom(),
  gapId: uuid("gap_id")
    .notNull()
    .references(() => gap.id),
  text: text("text").notNull(),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
});

export const brief = pgTable("brief", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspace.id),
  periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
  bodyJson: jsonb("body_json").notNull(),
});


export const sourceSection = pgTable("source_section", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id").notNull().references(() => source.id, { onDelete: "cascade" }),
  ordinal: integer("ordinal").notNull(),
  title: text("title"),
  headingPath: jsonb("heading_path").$type<string[]>().notNull().default([]),
  content: text("content").notNull(),
  pageStart: integer("page_start"),
  pageEnd: integer("page_end"),
  url: text("url"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  sourceOrdinalIndex: index("source_section_source_ordinal_idx").on(table.sourceId, table.ordinal),
}));

export const processingJob = pgTable("processing_job", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
  sourceId: uuid("source_id").notNull().references(() => source.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("ingest"),
  status: text("status").notNull().default("queued"), // queued | processing | completed | failed
  attemptCount: integer("attempt_count").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  availableAt: timestamp("available_at", { withTimezone: true }).defaultNow().notNull(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  queueIndex: index("processing_job_queue_idx").on(table.status, table.availableAt),
  sourceIndex: index("processing_job_source_idx").on(table.sourceId, table.createdAt),
}));

export const agentConfig = pgTable("agent_config", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
  instructions: text("instructions").notNull().default(""),
  tone: text("tone").notNull().default("professional"),
  settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  workspaceUnique: uniqueIndex("agent_config_workspace_unique").on(table.workspaceId),
}));
