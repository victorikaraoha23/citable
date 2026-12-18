import { describe, it, expect } from "vitest";
import {
  workspace,
  source,
  chunk,
  question,
  answer,
  gap,
  draft,
  brief,
} from "@/lib/db/schema";

describe("db schema", () => {
  it("exports all core tables", () => {
    expect(workspace).toBeDefined();
    expect(source).toBeDefined();
    expect(chunk).toBeDefined();
    expect(question).toBeDefined();
    expect(answer).toBeDefined();
    expect(gap).toBeDefined();
    expect(draft).toBeDefined();
    expect(brief).toBeDefined();
  });

  it("workspace table has expected columns", () => {
    const columns = Object.keys((workspace as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("name");
    expect(columns).toContain("created_at");
  });

  it("source table has expected columns", () => {
    const columns = Object.keys((source as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("workspace_id");
    expect(columns).toContain("title");
    expect(columns).toContain("kind");
    expect(columns).toContain("raw_text");
    expect(columns).toContain("added_at");
    expect(columns).toContain("status");
  });

  it("chunk table has expected columns", () => {
    const columns = Object.keys((chunk as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("source_id");
    expect(columns).toContain("ordinal");
    expect(columns).toContain("text");
    expect(columns).toContain("embedding");
    expect(columns).toContain("anchor");
  });

  it("question table has expected columns", () => {
    const columns = Object.keys((question as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("workspace_id");
    expect(columns).toContain("text");
    expect(columns).toContain("asked_at");
    expect(columns).toContain("channel");
  });

  it("answer table has expected columns", () => {
    const columns = Object.keys((answer as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("question_id");
    expect(columns).toContain("text");
    expect(columns).toContain("confidence");
    expect(columns).toContain("citations");
  });

  it("gap table has expected columns", () => {
    const columns = Object.keys((gap as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("question_id");
    expect(columns).toContain("reason");
    expect(columns).toContain("status");
  });

  it("draft table has expected columns", () => {
    const columns = Object.keys((draft as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("gap_id");
    expect(columns).toContain("text");
    expect(columns).toContain("approved_at");
  });

  it("brief table has expected columns", () => {
    const columns = Object.keys((brief as any).columns);
    expect(columns).toContain("id");
    expect(columns).toContain("workspace_id");
    expect(columns).toContain("period_start");
    expect(columns).toContain("period_end");
    expect(columns).toContain("body_json");
  });
});
