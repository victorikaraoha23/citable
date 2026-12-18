import { describe, it, expect } from "vitest";
import {
  user,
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
    expect(user).toBeDefined();
    expect(workspace).toBeDefined();
    expect(source).toBeDefined();
    expect(chunk).toBeDefined();
    expect(question).toBeDefined();
    expect(answer).toBeDefined();
    expect(gap).toBeDefined();
    expect(draft).toBeDefined();
    expect(brief).toBeDefined();
  });

  it("user table has expected columns", () => {
    expect((user as any).id).toBeDefined();
    expect((user as any).email).toBeDefined();
    expect((user as any).passwordHash).toBeDefined();
    expect((user as any).workspaceId).toBeDefined();
    expect((user as any).createdAt).toBeDefined();
  });

  it("workspace table has expected columns", () => {
    expect((workspace as any).id).toBeDefined();
    expect((workspace as any).name).toBeDefined();
    expect((workspace as any).createdAt).toBeDefined();
  });

  it("source table has expected columns", () => {
    expect((source as any).id).toBeDefined();
    expect((source as any).workspaceId).toBeDefined();
    expect((source as any).title).toBeDefined();
    expect((source as any).kind).toBeDefined();
    expect((source as any).rawText).toBeDefined();
    expect((source as any).addedAt).toBeDefined();
    expect((source as any).status).toBeDefined();
  });

  it("chunk table has expected columns", () => {
    expect((chunk as any).id).toBeDefined();
    expect((chunk as any).sourceId).toBeDefined();
    expect((chunk as any).ordinal).toBeDefined();
    expect((chunk as any).text).toBeDefined();
    expect((chunk as any).embedding).toBeDefined();
    expect((chunk as any).anchor).toBeDefined();
  });

  it("question table has expected columns", () => {
    expect((question as any).id).toBeDefined();
    expect((question as any).workspaceId).toBeDefined();
    expect((question as any).text).toBeDefined();
    expect((question as any).askedAt).toBeDefined();
    expect((question as any).channel).toBeDefined();
  });

  it("answer table has expected columns", () => {
    expect((answer as any).id).toBeDefined();
    expect((answer as any).questionId).toBeDefined();
    expect((answer as any).text).toBeDefined();
    expect((answer as any).confidence).toBeDefined();
    expect((answer as any).citations).toBeDefined();
  });

  it("gap table has expected columns", () => {
    expect((gap as any).id).toBeDefined();
    expect((gap as any).questionId).toBeDefined();
    expect((gap as any).workspaceId).toBeDefined();
    expect((gap as any).reason).toBeDefined();
    expect((gap as any).status).toBeDefined();
    expect((gap as any).createdAt).toBeDefined();
  });

  it("draft table has expected columns", () => {
    expect((draft as any).id).toBeDefined();
    expect((draft as any).gapId).toBeDefined();
    expect((draft as any).text).toBeDefined();
    expect((draft as any).approvedAt).toBeDefined();
  });

  it("brief table has expected columns", () => {
    expect((brief as any).id).toBeDefined();
    expect((brief as any).workspaceId).toBeDefined();
    expect((brief as any).periodStart).toBeDefined();
    expect((brief as any).periodEnd).toBeDefined();
    expect((brief as any).bodyJson).toBeDefined();
  });
});
