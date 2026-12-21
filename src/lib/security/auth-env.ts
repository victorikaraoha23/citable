export function validateAuthEnv(): void {
  if (!process.env.WORKOS_CLIENT_ID) throw new Error("WORKOS_CLIENT_ID is not set");
  if (!process.env.WORKOS_COOKIE_PASSWORD || process.env.WORKOS_COOKIE_PASSWORD.length < 32) {
    throw new Error("WORKOS_COOKIE_PASSWORD must contain at least 32 characters");
  }
  if (!process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI) throw new Error("NEXT_PUBLIC_WORKOS_REDIRECT_URI is not set");
  let redirect: URL;
  try { redirect = new URL(process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI); }
  catch { throw new Error("NEXT_PUBLIC_WORKOS_REDIRECT_URI must be an absolute URL"); }
  if (!['http:', 'https:'].includes(redirect.protocol)) throw new Error("NEXT_PUBLIC_WORKOS_REDIRECT_URI must use HTTP or HTTPS");
  if (process.env.NODE_ENV === "production" && redirect.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_WORKOS_REDIRECT_URI must use HTTPS in production");
  }
}
