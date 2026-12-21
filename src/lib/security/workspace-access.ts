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
  // Workspace IDs are UUIDs. Reject malformed values before PostgreSQL casts them,
  // so invalid client input cannot turn an authorization check into a 500 response.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(workspaceId)) {
    return false;
  }
  const [record] = await getDb().select({ accessKeyHash: workspace.accessKeyHash })
    .from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
  return matchesWorkspaceKey(supplied, record?.accessKeyHash);
}
