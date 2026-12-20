import { describe, expect, it } from "vitest";
import { verifyCitations } from "@/lib/retrieval/verify-citations";

const evidence = [{
  id: "chunk-1",
  text: "Refunds are available within 30 days of purchase.",
  sourceId: "source-1",
  sourceTitle: "Refund policy",
  anchor: "source-source-1#chunk-0",
}];

describe("verifyCitations", () => {
  it("returns source metadata from retrieved evidence for exact quotations", () => {
    expect(verifyCitations([{ chunkId: "chunk-1", quote: "within 30 days of purchase" }], evidence)).toEqual([{
      chunkId: "chunk-1",
      sourceId: "source-1",
      sourceTitle: "Refund policy",
      anchor: "source-source-1#chunk-0",
      quote: "within 30 days of purchase",
    }]);
  });

  it("rejects invented chunks and quotations that do not exactly match", () => {
    expect(verifyCitations([
      { chunkId: "missing", quote: "Refunds are available" },
      { chunkId: "chunk-1", quote: "Refunds last 90 days" },
      { chunkId: "chunk-1", quote: "  " },
    ], evidence)).toEqual([]);
  });
});
