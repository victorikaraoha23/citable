import "server-only";
import { Bucket } from "@upstash/blob";

let bucket: Bucket | null = null;

export function getSourceBucket(): Bucket {
  if (!bucket) {
    const token = process.env.UPSTASH_BLOB_TOKEN;
    if (!token) throw new Error("UPSTASH_BLOB_TOKEN is not configured.");
    bucket = new Bucket({ token, retry: { retries: 2 } });
  }
  return bucket;
}
