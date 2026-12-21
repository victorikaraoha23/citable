import { describe, expect, it } from "vitest";
import { isRequestBodyInvalid, isRequestBodyTooLarge, readFormDataBody, readJsonBody, readRequestBody } from "@/lib/http/request-body";

function streamedRequest(chunks: string[], headers: HeadersInit = {}): Request {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Request("https://citable.test/api", { method: "POST", headers, body, duplex: "half" } as RequestInit);
}

describe("bounded request body readers", () => {
  it("reads a JSON object when Content-Length is absent", async () => {
    const req = streamedRequest(['{"question":"hello"}']);
    await expect(readJsonBody(req, 100)).resolves.toEqual({ question: "hello" });
  });

  it("rejects oversized chunked bodies based on actual streamed bytes", async () => {
    const req = streamedRequest(["1234", "5678"]);
    await expect(readRequestBody(req, 7)).rejects.toSatisfy(isRequestBodyTooLarge);
  });

  it("rejects a forged low Content-Length when the stream is larger", async () => {
    const req = streamedRequest(["12345678"], { "content-length": "1" });
    await expect(readRequestBody(req, 7)).rejects.toSatisfy(isRequestBodyTooLarge);
  });

  it("rejects a declared oversized body before parsing", async () => {
    const req = streamedRequest(["{}"], { "content-length": "1000" });
    await expect(readJsonBody(req, 10)).rejects.toSatisfy(isRequestBodyTooLarge);
  });

  it("rejects invalid JSON and non-object JSON", async () => {
    await expect(readJsonBody(streamedRequest(["{" ]), 100)).rejects.toSatisfy(isRequestBodyInvalid);
    await expect(readJsonBody(streamedRequest(["[]"]), 100)).rejects.toSatisfy(isRequestBodyInvalid);
  });

  it("parses multipart data only after enforcing the byte cap", async () => {
    const boundary = "citable-test-boundary";
    const payload = `--${boundary}\r\nContent-Disposition: form-data; name="title"\r\n\r\nHelp guide\r\n--${boundary}--\r\n`;
    const req = new Request("https://citable.test/api", {
      method: "POST",
      headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "content-length": "1" },
      body: payload,
    });
    const parsed = await readFormDataBody(req, 1000);
    expect(parsed.get("title")).toBe("Help guide");
  });
});
