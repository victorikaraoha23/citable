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
  sourceSection,
  processingJob,
  agentConfig,
  connectedRepository,
  apiProvider,
  apiChange,
  integrationReference,
  impactFinding,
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
    expect(sourceSection).toBeDefined();
    expect(processingJob).toBeDefined();
    expect(agentConfig).toBeDefined();
  });

  it("workspace table has expected columns", () => {
    expect((workspace as any).id).toBeDefined();
    expect((workspace as any).name).toBeDefined();
    expect((workspace as any).userId).toBeDefined();
    expect((workspace as any).widgetKey).toBeDefined();
    expect((workspace as any).widgetAllowedOrigins).toBeDefined();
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
    expect((source as any).storageKey).toBeDefined();
    expect((source as any).originalFilename).toBeDefined();
    expect((source as any).contentHash).toBeDefined();
  });

  it("chunk table has expected columns", () => {
    expect((chunk as any).id).toBeDefined();
    expect((chunk as any).sourceId).toBeDefined();
    expect((chunk as any).ordinal).toBeDefined();
    expect((chunk as any).text).toBeDefined();
    expect((chunk as any).embedding).toBeDefined();
    expect((chunk as any).embeddingVector).toBeDefined();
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

describe("knowledge ingestion schema", () => {
  it("tracks structured source sections and provenance", () => {
    expect((sourceSection as any).sourceId).toBeDefined();
    expect((sourceSection as any).headingPath).toBeDefined();
    expect((sourceSection as any).pageStart).toBeDefined();
    expect((sourceSection as any).pageEnd).toBeDefined();
    expect((sourceSection as any).metadata).toBeDefined();
  });

  it("tracks retryable processing jobs", () => {
    expect((processingJob as any).workspaceId).toBeDefined();
    expect((processingJob as any).sourceId).toBeDefined();
    expect((processingJob as any).status).toBeDefined();
    expect((processingJob as any).attemptCount).toBeDefined();
    expect((processingJob as any).availableAt).toBeDefined();
  });

  it("stores workspace-scoped agent instructions", () => {
    expect((agentConfig as any).workspaceId).toBeDefined();
    expect((agentConfig as any).instructions).toBeDefined();
    expect((agentConfig as any).tone).toBeDefined();
    expect((agentConfig as any).settings).toBeDefined();
  });
});


describe("Integration Intelligence schema", () => {
  it("exports repository, provider, change, reference and finding tables", () => {
    expect(connectedRepository).toBeDefined();
    expect(apiProvider).toBeDefined();
    expect(apiChange).toBeDefined();
    expect(integrationReference).toBeDefined();
    expect(impactFinding).toBeDefined();
  });

  it("keeps repositories workspace-scoped and tracks analyzed revisions", () => {
    expect((connectedRepository as any).workspaceId).toBeDefined();
    expect((connectedRepository as any).repositoryFullName).toBeDefined();
    expect((connectedRepository as any).lastAnalyzedSha).toBeDefined();
    expect((connectedRepository as any).permissions).toBeDefined();
  });

  it("stores provider change provenance and structured before/after states", () => {
    expect((apiProvider as any).slug).toBeDefined();
    expect((apiProvider as any).documentationUrl).toBeDefined();
    expect((apiChange as any).providerId).toBeDefined();
    expect((apiChange as any).sourceUrl).toBeDefined();
    expect((apiChange as any).beforeState).toBeDefined();
    expect((apiChange as any).afterState).toBeDefined();
  });

  it("stores code locations and evidence-backed impact findings", () => {
    expect((integrationReference as any).repositoryId).toBeDefined();
    expect((integrationReference as any).filePath).toBeDefined();
    expect((integrationReference as any).startLine).toBeDefined();
    expect((integrationReference as any).commitSha).toBeDefined();
    expect((impactFinding as any).changeId).toBeDefined();
    expect((impactFinding as any).confidence).toBeDefined();
    expect((impactFinding as any).affectedReferences).toBeDefined();
    expect((impactFinding as any).evidence).toBeDefined();
  });
});
