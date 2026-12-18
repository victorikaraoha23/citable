import { pgTable, uuid, text, timestamp, jsonb, integer } from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspace.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const workspace = pgTable("workspace", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const source = pgTable("source", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspace.id),
  title: text("title").notNull(),
  kind: text("kind").notNull(), // md | pdf | url | draft
  rawText: text("raw_text").notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
  status: text("status").notNull().default("ready"), // ready | failed | processing
});

export const chunk = pgTable("chunk", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id")
    .notNull()
    .references(() => source.id),
  ordinal: integer("ordinal").notNull(),
  text: text("text").notNull(),
  embedding: text("embedding"), // JSON string of float array
  anchor: text("anchor"), // citation anchor, e.g. "source.md#L10-L20"
});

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
  confidence: integer("confidence").notNull(), // 0-100
  citations: jsonb("citations").$type<Array<{ chunkId: string; sourceId: string; quote: string }>>(),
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
