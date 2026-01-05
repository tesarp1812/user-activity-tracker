// Native fetch in Node 18+
const BASE_URL = 'http://127.0.0.1:3000';

async function verifyDocker() {
  console.log(`🚀 Starting Docker Verification against ${BASE_URL}...`);

  try {
    // 1. Register
    console.log("\n📝 1. Registering Client...");
    const regRes = await fetch(`${BASE_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: "DockerTester", email: "docker@test.com" })
    });
    
    if (regRes.status !== 200) throw new Error(`Register failed: ${regRes.status} ${await regRes.text()}`);
    const regData = await regRes.json() as any;
    console.log("✅ Registered:", regData);
    const { api_key } = regData;

    // 2. Auth
    console.log("\n🔑 2. Authenticating...");
    const authRes = await fetch(`${BASE_URL}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key })
    });

    if (authRes.status !== 200) throw new Error(`Auth failed: ${authRes.status} ${await authRes.text()}`);
    const authData = await authRes.json() as any;
    console.log("✅ Authenticated. Token received.");
    const { token } = authData;

    // 3. Log
    console.log("\n📊 3. Sending Log...");
    const logRes = await fetch(`${BASE_URL}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key, endpoint: "/docker/test" })
    });

    if (logRes.status !== 200) throw new Error(`Log failed: ${logRes.status} ${await logRes.text()}`);
    const logData = await logRes.json();
    console.log("✅ Log Sent:", logData);

    // 4. Usage
    console.log("\n📈 4. Checking Usage...");
    const usageRes = await fetch(`${BASE_URL}/api/usage/daily`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (usageRes.status !== 200) throw new Error(`Usage failed: ${usageRes.status} ${await usageRes.text()}`);
    const usageData = await usageRes.json();
    console.log("✅ Usage Data:", usageData);

    console.log("\n🎉 DOCKER VERIFICATION PASSED!");
  } catch (err) {
    console.error("\n❌ VERIFICATION FAILED:", err);
    if (err.cause) console.error("Cause:", err.cause);
    process.exit(1);
  }
}

verifyDocker();
