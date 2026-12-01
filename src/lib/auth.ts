import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { sessionSecret, SECRET_ENV_NAMES } from "./env";

const COOKIE = "bms_session";
const STOREFRONT_COOKIE = "bms_customer_session";

function secret() {
  const s = sessionSecret();
  if (!s) {
    throw new Error(`Session secret is not configured. Set one of ${SECRET_ENV_NAMES.join(", ")} to a value of at least 32 characters.`);
  }
  return new TextEncoder().encode(s);
}

export type SessionPayload = {
  uid: number;
  storeId: string;
  role: string;
  authGeneration: string;
};

export type StorefrontSessionPayload = {
  customerId: number;
  storeId: string;
};

export async function createStorefrontSession(payload: StorefrontSessionPayload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secret());
  const jar = await cookies();
  jar.set(STOREFRONT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14h")
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 14,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getStorefrontSession(): Promise<StorefrontSessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(STOREFRONT_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.customerId !== "number" || typeof payload.storeId !== "string") return null;
    return { customerId: payload.customerId, storeId: payload.storeId };
  } catch {
    return null;
  }
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function clearStorefrontSession() {
  const jar = await cookies();
  jar.delete(STOREFRONT_COOKIE);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  // Support bcrypt and legacy pbkdf2 format: salt$hex
  if (hash.startsWith("$2")) return bcrypt.compare(password, hash);
  if (hash.includes("$")) {
    const [salt, digest] = hash.split("$", 2);
    const { pbkdf2Sync, timingSafeEqual } = await import("crypto");
    const check = pbkdf2Sync(password, salt, 80000, 32, "sha256").toString("hex");
    try { return timingSafeEqual(Buffer.from(check), Buffer.from(digest)); } catch { return false; }
  }
  return false;
}
