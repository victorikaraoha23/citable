import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { log, childLogger } from "@/lib/logger";

const originalLogLevel = process.env.LOG_LEVEL;
const originalError = console.error;
const originalLog = console.log;

let errorMock: ReturnType<typeof vi.fn>;
let logMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  process.env.LOG_LEVEL = "debug";
  errorMock = vi.fn();
  logMock = vi.fn();
  console.error = errorMock as unknown as typeof console.error;
  console.log = logMock as unknown as typeof console.log;
});

afterEach(() => {
  process.env.LOG_LEVEL = originalLogLevel;
  console.error = originalError;
  console.log = originalLog;
  vi.restoreAllMocks();
});

describe("log", () => {
  it("outputs structured JSON with timestamp, level, message, service", () => {
    log("info", "test message", { requestId: "req_123" });
    const output = logMock.mock.calls[0][0];
    const parsed = JSON.parse(output);
    expect(parsed.timestamp).toBeDefined();
    expect(parsed.level).toBe("info");
    expect(parsed.message).toBe("test message");
    expect(parsed.service).toBe("citable");
    expect(parsed.requestId).toBe("req_123");
  });

  it("respects LOG_LEVEL threshold", () => {
    process.env.LOG_LEVEL = "error";
    const logSpy = vi.spyOn(console, "log");
    const errorSpy = vi.spyOn(console, "error");
    log("debug", "debug message");
    log("info", "info message");
    log("warn", "warn message");
    log("error", "error message");
    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("uses error console for error level", () => {
    log("error", "something failed");
    expect(errorMock).toHaveBeenCalledTimes(1);
    expect(logMock).not.toHaveBeenCalled();
  });
});

describe("childLogger", () => {
  it("returns the context object as-is", () => {
    const ctx = { requestId: "req_456" };
    expect(childLogger(ctx)).toBe(ctx);
  });
});
