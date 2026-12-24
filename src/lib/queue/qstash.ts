import "server-only";
import { Client } from "@upstash/qstash";

function getQStashClient(): Client {
  const token = process.env.QSTASH_TOKEN;
  if (!token) throw new Error("QSTASH_TOKEN is not configured.");
  return new Client({ token });
}

export async function enqueueIngestion(
  jobId: string,
  options: { delaySeconds?: number; deduplicationId?: string } = {},
): Promise<void> {
  const appUrl = process.env.APP_URL;
  if (!appUrl) throw new Error("APP_URL is not configured.");
  const destination = new URL("/api/jobs/ingest", appUrl).toString();
  await getQStashClient().publishJSON({
    url: destination,
    body: { jobId },
    retries: 5,
    delay: options.delaySeconds,
    deduplicationId: options.deduplicationId || `citable-ingest-${jobId}`,
  });
}
