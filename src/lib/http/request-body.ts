/** Raised when a request body exceeds the endpoint's explicit byte budget. */
export class RequestBodyInvalidError extends Error {
  constructor(message = "Request body is invalid.") {
    super(message);
    this.name = "RequestBodyInvalidError";
  }
}

export class RequestBodyTooLargeError extends Error {
  constructor(readonly maxBytes: number) {
    super(`Request body exceeds the ${maxBytes}-byte limit.`);
    this.name = "RequestBodyTooLargeError";
  }
}

/**
 * Read a request body with a hard streaming limit. Content-Length is only an
 * early rejection hint; the streamed byte count is authoritative.
 */
export async function readRequestBody(req: Request, maxBytes: number): Promise<Uint8Array> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new RangeError("maxBytes must be a positive safe integer");
  const declaredLength = req.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    await req.body?.cancel().catch(() => undefined);
    throw new RequestBodyTooLargeError(maxBytes);
  }
  if (!req.body) return new Uint8Array();

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new RequestBodyTooLargeError(maxBytes);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function readJsonBody(req: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const bytes = await readRequestBody(req, maxBytes);
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new RequestBodyInvalidError("Request body must contain valid JSON.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RequestBodyInvalidError("Request body must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

export async function readFormDataBody(req: Request, maxBytes: number): Promise<FormData> {
  const bytes = await readRequestBody(req, maxBytes);
  const headers = new Headers(req.headers);
  // The original length may be absent or intentionally inaccurate; the replay
  // request is built from the exact bytes we just bounded.
  headers.delete("content-length");
  headers.delete("transfer-encoding");
  const replay = new Request(req.url, { method: "POST", headers, body: Buffer.from(bytes) });
  try {
    return await replay.formData();
  } catch {
    throw new RequestBodyInvalidError("Multipart request body is invalid.");
  }
}

export function isRequestBodyTooLarge(error: unknown): error is RequestBodyTooLargeError {
  return error instanceof RequestBodyTooLargeError;
}

export function isRequestBodyInvalid(error: unknown): error is RequestBodyInvalidError {
  return error instanceof RequestBodyInvalidError;
}
