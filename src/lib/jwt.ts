import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "meridian_session";

export type SessionToken = {
  sub: string;
  email: string;
  role: string;
  name: string;
};

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }
  return new TextEncoder().encode(value);
}

export async function signSession(payload: SessionToken) {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function readSession(token: string): Promise<SessionToken | null> {
  try {
    const key = secret();
    const { payload } = await jwtVerify(token, key);
    const sub = String(payload.sub || "");
    const email = String(payload.email || "");
    const role = String(payload.role || "");
    const name = String(payload.name || "");
    if (!sub || !email || !role) return null;
    return { sub, email, role, name };
  } catch {
    return null;
  }
}
