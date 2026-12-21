import "server-only";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { eq, and, isNull } from "drizzle-orm";
import { getDb, workspace } from "@/lib/db";

export async function getCurrentUser() {
  const auth = await withAuth();
  return auth.user;
}

export async function hasWorkspaceAccess(_req: Request, workspaceId: string): Promise<boolean> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(workspaceId)) return false;
  const user = await getCurrentUser();
  if (!user) return false;
  const [owned] = await getDb().select({ id: workspace.id }).from(workspace)
    .where(and(eq(workspace.id, workspaceId), eq(workspace.userId, user.id))).limit(1);
  return Boolean(owned);
}

export async function claimWorkspace(workspaceId: string, accessKey: string, userId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(workspaceId)) return false;
  const { matchesWorkspaceKey } = await import("@/lib/security/workspace-access");
  const db = getDb();
  return db.transaction(async tx => {
    const [record] = await tx.select({ id: workspace.id, userId: workspace.userId, accessKeyHash: workspace.accessKeyHash })
      .from(workspace).where(eq(workspace.id, workspaceId)).limit(1).for("update");
    if (!record || !matchesWorkspaceKey(accessKey, record.accessKeyHash)) return false;
    if (record.userId && record.userId !== userId) return false;
    if (!record.userId) {
      await tx.update(workspace).set({ userId }).where(and(eq(workspace.id, workspaceId), isNull(workspace.userId)));
    }
    return true;
  });
}
