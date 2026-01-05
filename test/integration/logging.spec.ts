import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { app } from "../../src/app";
import { cleanup } from "../setup";
import { redis } from "../../src/infra/redis";
import { prisma } from "../../src/infra/prisma";
// Ensure modules are loaded
import "../../src/modules/client";
import "../../src/modules/auth";
import "../../src/modules/logs";
import "../../src/modules/usage";

describe("Logging & Usage Integration", () => {
  let api_key: string;
  let token: string;
  let client_id: string;

  beforeAll(async () => {
    await app.ready();
    await cleanup();

    // Setup Client
    const res = await app.inject({
      method: "POST",
      url: "/api/register",
      payload: { name: "Log User", email: "log@user.com" },
    });
    const body = res.json();
    api_key = body.api_key;
    client_id = body.client_id;
    
    // Get Token
    const auth = await app.inject({
        method: "POST",
        url: "/api/auth",
        payload: { api_key }
    });
    token = auth.json().token;
  });

  afterAll(async () => {
    await app.close();
  });

  it("should log activity and increment redis counter", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/logs",
      payload: { api_key, endpoint: "/api/test" },
    });
    expect(res.statusCode).toBe(200);

    // Check Redis
    const date = new Date().toISOString().slice(0, 10);
    const count = await redis.get(`usage:${client_id}:${date}`);
    expect(count).toBe("1");

    // Check DB
    const logs = await prisma.activityLog.findMany({ where: { clientId: client_id } });
    expect(logs.length).toBe(1);
    expect(logs[0].endpoint).toBe("/api/test");
  });

  it("should retrieve daily usage", async () => {
     // Check Usage Endpoint
     const res = await app.inject({
        method: "GET",
        url: "/api/usage/daily",
        headers: { Authorization: `Bearer ${token}` }
     });
     
     expect(res.statusCode).toBe(200);
     const data = res.json();
     // Should return array with count
     expect(Array.isArray(data)).toBe(true);
     expect(data[0]._count).toBe(1);
     expect(data[0].clientId).toBe(client_id);
  });
});
