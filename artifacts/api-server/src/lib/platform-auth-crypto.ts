import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback) as (
  password: Buffer,
  salt: Buffer,
  keyLength: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;

const SCRYPT_N = 65_536;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAX_MEMORY = 128 * 1024 * 1024;

export type UsernameCheck =
  | { valid: true; display: string; key: string }
  | { valid: false; message: string };

export function checkUsername(value: unknown): UsernameCheck {
  if (typeof value !== "string") {
    return { valid: false, message: "Choose a username using 3–30 letters, numbers, or underscores." };
  }
  const display = value.trim();
  if (!/^[A-Za-z0-9_]{3,30}$/.test(display)) {
    return { valid: false, message: "Choose a username using 3–30 letters, numbers, or underscores." };
  }
  return { valid: true, display, key: display.toLocaleLowerCase("en-US") };
}

export function checkPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 12 && value.length <= 128;
}

export function createPublicDsId(): string {
  return `DS-${randomBytes(12).toString("hex").toUpperCase()}`;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const derived = await scrypt(Buffer.from(password, "utf8"), salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAX_MEMORY,
  });
  return `scrypt$${SCRYPT_N},${SCRYPT_R},${SCRYPT_P}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, params, saltValue, hashValue, extra] = encoded.split("$");
  if (algorithm !== "scrypt" || !params || !saltValue || !hashValue || extra !== undefined) return false;
  const [nValue, rValue, pValue] = params.split(",").map(Number);
  if (nValue !== SCRYPT_N || rValue !== SCRYPT_R || pValue !== SCRYPT_P) return false;
  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(hashValue, "base64url");
  if (salt.length !== SALT_LENGTH || expected.length !== KEY_LENGTH) return false;
  const actual = await scrypt(Buffer.from(password, "utf8"), salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAX_MEMORY,
  });
  return timingSafeEqual(actual, expected);
}
