import "server-only";
import { BlobError, uploadHandler, uploadRoute, uniquePath } from "@upstash/blob";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getCurrentUser } from "@/lib/security/auth";
import { getDb, workspace, source, processingJob } from "@/lib/db";
import { getSourceBucket } from "@/lib/storage/blob";
import { enqueueIngestion } from "@/lib/queue/qstash";

type UploadContext = { userId: string };
const uploadInput = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().trim().max(180).optional(),
});

const sourceUpload = uploadRoute<UploadContext>()({
  input: uploadInput,
  constraints: {
    maxSize: "10mb",
    contentTypes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
  },
  onBeforeUpload: async ({ ctx, input, file }) => {
    const [owned] = await getDb().select({ id: workspace.id }).from(workspace)
      .where(and(eq(workspace.id, input.workspaceId), eq(workspace.userId, ctx.userId))).limit(1);
    if (!owned) throw new BlobError("forbidden");
    const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
    if (file.size <= 0 || file.size > (isPdf ? 4 : 10) * 1024 * 1024) throw new BlobError("too_large");
    const name = file.name.trim();
    if (!name || name.length > 240 || name.includes("/") || name.includes("\\")) throw new BlobError("invalid_input");
    const isImage = file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(name);
    if (isImage && !process.env.OPENROUTER_VISION_MODEL) {
      throw new BlobError("invalid_input", { message: "Image extraction is not configured yet. Please try a PDF or DOCX file." });
    }
    return {
      path: uniquePath`workspaces/${input.workspaceId}/${name}`,
      state: {
        workspaceId: input.workspaceId,
        title: input.title?.trim() || name.replace(/\.[^.]+$/, ""),
      },
    };
  },
  onUploadComplete: async ({ state, path, file }) => {
    const db = getDb();
    const [existing] = await db.select().from(source).where(eq(source.storageKey, path)).limit(1);
    if (existing) {
      const [job] = await db.select().from(processingJob).where(eq(processingJob.sourceId, existing.id)).limit(1);
      if (job?.status === "queued") {
        try { await enqueueIngestion(job.id); }
        catch (error) { console.error("Could not re-publish an existing ingestion job:", error); }
      }
      return { sourceId: existing.id, title: existing.title, status: existing.status };
    }

    const created = await db.transaction(async (tx) => {
      const [record] = await tx.insert(source).values({
        workspaceId: state.workspaceId,
        title: state.title,
        kind: "file",
        rawText: "",
        status: "queued",
        originalFilename: file.name,
        mimeType: file.type || "application/octet-stream",
        byteSize: file.size,
        storageKey: path,
      }).onConflictDoNothing({ target: source.storageKey }).returning();
      if (!record) {
        const [duplicate] = await tx.select().from(source).where(eq(source.storageKey, path)).limit(1);
        return { record: duplicate, job: null, inserted: false };
      }
      const [job] = await tx.insert(processingJob).values({
        workspaceId: state.workspaceId,
        sourceId: record.id,
        type: "ingest",
        status: "queued",
      }).returning();
      if (!job) throw new Error("Could not create the ingestion job.");
      return { record, job, inserted: true };
    });
    if (!created.record) throw new Error("Could not create the source record.");
    if (!created.inserted || !created.job) {
      return { sourceId: created.record.id, title: created.record.title, status: created.record.status };
    }

    try {
      await enqueueIngestion(created.job.id);
    } catch (error) {
      await db.delete(source).where(eq(source.id, created.record.id));
      throw error;
    }
    return { sourceId: created.record.id, title: created.record.title, status: "queued" };
  },
});

function createSourceUploads() {
  return uploadHandler({
  bucket: getSourceBucket(),
  endpoint: "/api/source-uploads",
  context: async () => {
    const user = await getCurrentUser();
    if (!user) throw new BlobError("unauthorized");
    return { userId: user.id };
  },
  routes: { source: sourceUpload },
  });
}

export type SourceUploads = ReturnType<typeof createSourceUploads>;
let handler: SourceUploads | null = null;
function getHandler(): SourceUploads {
  if (!handler) handler = createSourceUploads();
  return handler;
}

export async function GET(request: Request): Promise<Response> {
  return getHandler().GET(request);
}

export async function POST(request: Request): Promise<Response> {
  return getHandler().POST(request);
}
