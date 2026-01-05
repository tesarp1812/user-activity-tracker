import { describe, it, expect } from "vitest";
import { hashKey, hash, compare } from "../../src/utils/crypto";

describe("Crypto Utils", () => {
  describe("hashKey (Deterministic)", () => {
    it("should produce the same hash for the same input", () => {
      const key = "test-api-key";
      const hash1 = hashKey(key);
      const hash2 = hashKey(key);
      expect(hash1).toBe(hash2);
    });

    it("should produce different hashes for different inputs", () => {
      const hash1 = hashKey("key-1");
      const hash2 = hashKey("key-2");
      expect(hash1).not.toBe(hash2);
    });
  });

  describe("Bcrypt (Slow/Secure)", () => {
    it("should hash and compare correctly", async () => {
      const pass = "secret123";
      const hashed = await hash(pass);
      const isValid = await compare(pass, hashed);
      expect(isValid).toBe(true);
    });

    it("should reject invalid values", async () => {
      const pass = "secret123";
      const hashed = await hash(pass);
      const isValid = await compare("wrong-pass", hashed);
      expect(isValid).toBe(false);
    });
  });
});
