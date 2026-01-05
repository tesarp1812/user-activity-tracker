import { app } from "./src/app";
import { config } from "./src/config";
import "./src/modules/client";
import "./src/modules/auth"; // Ensure this is imported
import "./src/modules/logs";
import "./src/modules/usage";
import { redis } from "./src/infra/redis";
import { prisma } from "./src/infra/prisma";

async function verify() {
  console.log("🚀 Starting Verification...");

  try {
    // 1. Start Server logic (mock or real)
    // We will just use app.inject for testing without binding port
    await app.ready();

    // 2. Register Client
    console.log("📝 Registering Client...");
    const regRes = await app.inject({
      method: "POST",
      url: "/api/register",
      payload: {
        name: "Test Client",
        email: "test@example.com",
      },
    });
    console.log("Register Response:", regRes.statusCode, regRes.payload);
    if (regRes.statusCode !== 200) throw new Error("Registration failed");
    
    const { client_id, api_key } = regRes.json();
    console.log(`✅ Client registered: ${client_id}`);

    // 3. Exchange Key for Token (Auth)
    console.log("🔑 Exchanging Key for Token...");
    const authRes = await app.inject({
      method: "POST",
      url: "/api/auth",
      payload: { api_key },
    });
    console.log("Auth Response:", authRes.statusCode);
    if (authRes.statusCode !== 200) throw new Error("Auth failed");
    const { token } = authRes.json();

    // 4. Send Log (Activity)
    console.log("📊 Sending Activity Log...");
    const logRes = await app.inject({
      method: "POST",
      url: "/api/logs",
      payload: {
        api_key: api_key, // Sending raw key as expected
        endpoint: "/test/endpoint",
      },
    });
    console.log("Log Response:", logRes.statusCode, logRes.payload);
    if (logRes.statusCode !== 200) throw new Error("Logging failed");

    // 5. Check Usage (Authenticated)
    console.log("📈 Checking Usage...");
    const usageRes = await app.inject({
      method: "GET",
      url: "/api/usage/daily",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log("Usage Response:", usageRes.statusCode, usageRes.payload);
    if (usageRes.statusCode !== 200) throw new Error("Usage check failed");

    console.log("✅ VERIFICATION PASSED!");
  } catch (err) {
    console.error("❌ VERIFICATION FAILED:", err);
    process.exit(1);
  } finally {
    await app.close();
    await redis.quit();
    await prisma.$disconnect();
    process.exit(0);
  }
}

verify();
