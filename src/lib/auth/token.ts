import jwt from "jsonwebtoken";

const JWT_EXPIRES_IN = "7d";

export interface TokenPayload {
  userId: string;
  workspaceId?: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

export async function signToken(payload: TokenPayload): Promise<string> {
  if (!payload.userId) {
    throw new Error("userId is required");
  }
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  if (!token) {
    throw new Error("token is required");
  }
  const decoded = jwt.verify(token, getJwtSecret()) as TokenPayload;
  if (!decoded.userId) {
    throw new Error("invalid token payload");
  }
  return decoded;
}

export function validateBootEnv(): void {
  getJwtSecret();
}
