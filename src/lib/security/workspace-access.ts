import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, workspace } from "@/lib/db";

export function hashWorkspaceKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function matchesWorkspaceKey(supplied: string, storedHash: string | null | undefined): boolean {
  if (!/^[A-Za-z0-9_-]{40,100}$/.test(supplied) || !storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const actual = Buffer.from(hashWorkspaceKey(supplied), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function hasWorkspaceAccess(req: Request, workspaceId: string): Promise<boolean> {
  const supplied = req.headers.get("x-workspace-key") || "";
  if (!workspaceId) return false;
  const [record] = await getDb().select({ accessKeyHash: workspace.accessKeyHash })
    .from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
  return matchesWorkspaceKey(supplied, record?.accessKeyHash);
}
