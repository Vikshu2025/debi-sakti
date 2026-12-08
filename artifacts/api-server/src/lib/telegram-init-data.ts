import { createHmac, timingSafeEqual } from "node:crypto";

export const TELEGRAM_INIT_DATA_MAX_AGE_SECONDS = 60 * 60;
export const TELEGRAM_INIT_DATA_FUTURE_SKEW_SECONDS = 5 * 60;
const MAX_INIT_DATA_LENGTH = 8192;

export type TelegramInitDataVerification = {
  verified: true;
  authDate: number;
};

export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): TelegramInitDataVerification | null {
  if (
    typeof initData !== "string"
    || initData.length === 0
    || initData.length > MAX_INIT_DATA_LENGTH
    || typeof botToken !== "string"
    || botToken.length === 0
  ) return null;

  const params = new URLSearchParams(initData);
  const entries = [...params.entries()];
  if (entries.length === 0 || new Set(entries.map(([key]) => key)).size !== entries.length) return null;

  const hashes = params.getAll("hash");
  const authDates = params.getAll("auth_date");
  if (hashes.length !== 1 || authDates.length !== 1 || !/^[a-f0-9]{64}$/i.test(hashes[0] ?? "")) return null;
  if (!/^[0-9]{1,12}$/.test(authDates[0] ?? "")) return null;

  const authDate = Number(authDates[0]);
  if (!Number.isSafeInteger(authDate) || authDate <= 0) return null;
  if (authDate > nowSeconds + TELEGRAM_INIT_DATA_FUTURE_SKEW_SECONDS) return null;
  if (nowSeconds - authDate > TELEGRAM_INIT_DATA_MAX_AGE_SECONDS) return null;

  const dataCheckString = entries
    .filter(([key]) => key !== "hash")
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHash = createHmac("sha256", secretKey).update(dataCheckString).digest();
  const actualHash = Buffer.from(hashes[0]!, "hex");
  if (actualHash.length !== expectedHash.length || !timingSafeEqual(actualHash, expectedHash)) return null;

  return { verified: true, authDate };
}
