import { afterEach, describe, expect, it, vi } from "vitest";

const recognize = vi.fn().mockResolvedValue({ data: { text: "Text extracted from image" } });
const terminate = vi.fn().mockResolvedValue(undefined);
const createWorker = vi.fn().mockResolvedValue({ recognize, terminate });

vi.mock("tesseract.js", () => ({ createWorker }));
vi.mock("officeparser", () => {
  throw new Error("Office parser must not load while processing an image");
});
vi.mock("mammoth", () => {
  throw new Error("Word parser must not load while processing an image");
});
vi.mock("pdf-parse", () => {
  throw new Error("PDF parser must not load while processing an image");
});

import { extractDocument } from "@/lib/ingest/parse-document";

describe("image source extraction", () => {
  afterEach(() => vi.clearAllMocks());

  it("loads only the OCR engine for an image and extracts its text", async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const result = await extractDocument(png, "image/png", "receipt.png");

    expect(result).toMatchObject({
      kind: "image",
      text: "Text extracted from image",
      extractionMethod: "tesseract-js-local-ocr",
      mimeType: "image/png",
    });
    expect(createWorker).toHaveBeenCalledOnce();
    expect(recognize).toHaveBeenCalledOnce();
    expect(terminate).toHaveBeenCalledOnce();
  });
});
