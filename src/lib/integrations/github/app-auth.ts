import "server-only";
import { createSign, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const GITHUB_API = "https://api.github.com";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`GitHub App is not configured: ${name} is missing.`);
  return value;
}

export function createInstallState(workspaceId: string): { state: string; cookie: string } {
  const nonce = randomBytes(24).toString("base64url");
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ workspaceId, nonce, expiresAt })).toString("base64url");
  const signature = createHmac("sha256", requiredEnv("GITHUB_APP_STATE_SECRET")).update(payload).digest("base64url");
  const value = `${payload}.${signature}`;
  return { state: value, cookie: value };
}

export function verifyInstallState(state: string, cookie: string | undefined): string | null {
  if (!cookie || state !== cookie) return null;
  const [payload, signature] = state.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", requiredEnv("GITHUB_APP_STATE_SECRET")).update(payload).digest();
  let actual: Buffer;
  try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { workspaceId?: string; expiresAt?: number };
    if (!decoded.workspaceId || !/^[0-9a-f-]{36}$/i.test(decoded.workspaceId) || !decoded.expiresAt || decoded.expiresAt < Date.now()) return null;
    return decoded.workspaceId;
  } catch { return null; }
}

export function createAppJwt(): string {
  const appId = requiredEnv("GITHUB_APP_ID");
  const privateKey = requiredEnv("GITHUB_APP_PRIVATE_KEY").replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({ iat: now - 30, exp: now + 8 * 60, iss: appId })}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return `${unsigned}.${signer.sign(privateKey).toString("base64url")}`;
}

export async function githubAppFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${createAppJwt()}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GitHub App API request failed (${response.status}).`);
  return response.json() as Promise<T>;
}

export async function createInstallationToken(installationId: string): Promise<string> {
  const result = await githubAppFetch<{ token: string }>(`/app/installations/${encodeURIComponent(installationId)}/access_tokens`, { method: "POST" });
  if (!result.token) throw new Error("GitHub did not return an installation token.");
  return result.token;
}

export async function githubInstallationFetch<T>(installationId: string, path: string): Promise<T> {
  const token = await createInstallationToken(installationId);
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GitHub repository request failed (${response.status}).`);
  return response.json() as Promise<T>;
}
