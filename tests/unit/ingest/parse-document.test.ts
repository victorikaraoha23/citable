import { afterEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("@/lib/llm/provider", () => ({
  getAIGatewayClient: vi.fn(async () => ({ chat: { completions: { create } } })),
  getChatModel: vi.fn(() => "google/gemini-2.5-flash-lite"),
  getOpenRouterFallbackClient: vi.fn(() => ({ chat: { completions: { create } } })),
  withOpenRouterFallback: vi.fn(async (primary: () => Promise<unknown>) => primary()),
}));
vi.mock("officeparser", () => { throw new Error("Office parser must not load while processing an image"); });
vi.mock("mammoth", () => { throw new Error("Word parser must not load while processing an image"); });
vi.mock("pdf-parse", () => { throw new Error("PDF parser must not load while processing an image"); });

import { extractDocument } from "@/lib/ingest/parse-document";

describe("image source extraction", () => {
  afterEach(() => create.mockReset());

  it("sends the original image to the configured multimodal model and stores its extracted content", async () => {
    create.mockResolvedValueOnce({ choices: [{ message: { content: "Receipt\\nTotal: $24.50\\nDate: 2026-12-24" } }] });
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const result = await extractDocument(png, "image/png", "receipt.png");

    expect(result).toMatchObject({
      kind: "image",
      text: "Receipt\\nTotal: $24.50\\nDate: 2026-12-24",
      extractionMethod: "gemini-vision-image-extraction",
      mimeType: "image/png",
    });
    expect(create).toHaveBeenCalledOnce();
    const request = create.mock.calls[0][0];
    expect(request.model).toBe("google/gemini-2.5-flash-lite");
    expect(request.messages[0].content[1].type).toBe("image_url");
    expect(request.messages[0].content[1].image_url.url).toContain("data:image/png;base64,");
  });

  it("fails clearly when the vision model returns no usable content", async () => {
    create.mockResolvedValueOnce({ choices: [{ message: { content: " " } }] });
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    await expect(extractDocument(png, "image/png", "receipt.png")).rejects.toThrow("The image could not be read");
  });
});
