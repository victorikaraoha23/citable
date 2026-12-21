import { createHash, timingSafeEqual } from "node:crypto";

export function hashWorkspaceKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function matchesWorkspaceKey(supplied: string, storedHash: string | null | undefined): boolean {
  if (!/^[A-Za-z0-9_-]{40,100}$/.test(supplied) || !storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const actual = Buffer.from(hashWorkspaceKey(supplied), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
