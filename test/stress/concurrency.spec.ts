import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { app } from "../../src/app";
import { cleanup } from "../setup";
import { redis } from "../../src/infra/redis";
import { prisma } from "../../src/infra/prisma";
import "../../src/modules/client";
import "../../src/modules/logs";

describe("Concurrency Stress Test", () => {
  let api_key: string;
  let client_id: string;

  beforeAll(async () => {
    await app.ready();
    await cleanup();

    const res = await app.inject({
      method: "POST",
      url: "/api/register",
      payload: { name: "Stress User", email: "stress@user.com" },
    });
    const body = res.json();
    api_key = body.api_key;
    client_id = body.client_id;
  });

  afterAll(async () => {
    await app.close();
  });

  it("should handle 50 parallel log requests correctly", async () => {
    const requests = Array.from({ length: 50 }).map(() =>
      app.inject({
        method: "POST",
        url: "/api/logs",
        payload: { api_key, endpoint: "/stress" },
      })
    );

    await Promise.all(requests);

    // Give DB a moment if async (though we awaited app.inject, DB write is awaited in logs.ts logic now)
    // Wait, in logs.ts: "await prisma.activityLog.create" IS awaited inside the route handler?
    // Let's check logs.ts... Yes, I changed it to "await" inside try/catch.
    // So app.inject should wait for DB.

    // 1. Check Redis Counter
    const date = new Date().toISOString().slice(0, 10);
    const count = await redis.get(`usage:${client_id}:${date}`);
    expect(count).toBe("50");

    // 2. Check DB Count
    const dbCount = await prisma.activityLog.count({ where: { clientId: client_id } });
    expect(dbCount).toBe(50);
  });
});
