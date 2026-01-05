import bcrypt from "bcrypt";
import { createHash } from "crypto";

export const hash = (val: string) => bcrypt.hash(val, 10);
export const compare = (val: string, hashed: string) =>
  bcrypt.compare(val, hashed);

/**
 * Fast, deterministic hash for API Key lookups.
 * Not for passwords.
 */
export const hashKey = (key: string) => {
  return createHash("sha256").update(key).digest("hex");
};
