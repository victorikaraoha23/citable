const LOG_LEVEL = process.env.LOG_LEVEL || "info";

const LEVELS: Record<string, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function shouldLog(level: string): boolean {
  return (LEVELS[level] ?? 20) >= (LEVELS[LOG_LEVEL as keyof typeof LEVELS] ?? 20);
}

export interface LogContext {
  requestId?: string;
  service?: string;
  [key: string]: unknown;
}

export function log(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  ctx: LogContext = {}
) {
  if (!shouldLog(level)) return;
  const entry: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    message,
    service: "citable",
    ...ctx,
  };
  // Strip undefined values so JSON output stays clean
  Object.keys(entry).forEach((k) => entry[k] === undefined && delete entry[k]);
  if (level === "error") {
    console.error(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }
}

export function childLogger(ctx: LogContext): LogContext {
  return ctx;
}
