import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { log, childLogger } from "@/lib/logger";

const originalLogLevel = process.env.LOG_LEVEL;
const originalError = console.error;
const originalLog = console.log;

beforeEach(() => {
  process.env.LOG_LEVEL = "debug";
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  process.env.LOG_LEVEL = originalLogLevel;
  console.error = originalError;
  console.log = originalLog;
  vi.restoreAllMocks();
});

describe("log", () => {
  it("outputs structured JSON with timestamp, level, message, service", () => {
    const logSpy = vi.spyOn(console, "log");
    log("info", "test message", { requestId: "req_123" });
    const output = logSpy.mock.calls[0][0];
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
    const errorSpy = vi.spyOn(console, "error");
    log("error", "something failed");
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});

describe("childLogger", () => {
  it("returns the context object as-is", () => {
    const ctx = { requestId: "req_456" };
    expect(childLogger(ctx)).toBe(ctx);
  });
});
