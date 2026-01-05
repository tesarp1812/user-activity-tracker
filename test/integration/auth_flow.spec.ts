import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { app } from "../../src/app";
import { cleanup, teardown } from "../setup";
// Register modules
import "../../src/modules/client";
import "../../src/modules/auth"; // Make sure to import all modules
import "../../src/modules/logs";
import "../../src/modules/usage";

describe("Auth Flow Integration", () => {
  beforeAll(async () => {
    await app.ready();
    await cleanup();
  });

  afterAll(async () => {
    await teardown();
    await app.close();
  });

  it("should register a client and exchange key for token", async () => {
    // 1. Register
    const regRes = await app.inject({
      method: "POST",
      url: "/api/register",
      payload: { name: "Test User", email: "test@user.com" },
    });
    expect(regRes.statusCode).toBe(200);
    const { api_key } = regRes.json();
    expect(api_key).toBeDefined();

    // 2. Auth (Get Token)
    const authRes = await app.inject({
      method: "POST",
      url: "/api/auth",
      payload: { api_key },
    });
    expect(authRes.statusCode).toBe(200);
    const { token } = authRes.json();
    expect(token).toBeDefined();

    // 3. Auth Fail (Wrong Key)
    const failRes = await app.inject({
      method: "POST",
      url: "/api/auth",
      payload: { api_key: "wrong-key" },
    });
    expect(failRes.statusCode).toBe(401);
  });
});
