import { app } from "../app";
import { prisma } from "../infra/prisma";
import { redis } from "../infra/redis";
import { hashKey } from "../utils/crypto"; // Deterministic hash
import { z } from "zod";

const logSchema = z.object({
  api_key: z.string().min(1),
  endpoint: z.string().min(1),
});

app.post("/api/logs", async (req, res) => {
  const parse = logSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).send(parse.error);
  }

  const { api_key, endpoint } = parse.data;
  const ip = req.ip;

  // 1. Validate Client (Fast Lookup by Hash)
  const hashedKey = hashKey(api_key);
  const client = await prisma.client.findFirst({
    where: { apiKey: hashedKey },
  });

  if (!client) {
    return res.status(401).send({ message: "Invalid API Key" });
  }

  // 2. Rate Limiting / Usage Counting (Atomic)
  const date = new Date().toISOString().slice(0, 10);
  const redisKey = `usage:${client.id}:${date}`;

  try {
    const multi = redis.multi();
    multi.incr(redisKey);
    multi.expire(redisKey, 60 * 60 * 24); // Ensure expiry is set on every write or just do it safely
    await multi.exec();
  } catch (err) {
    app.log.error(err, "Redis error during log counting");
    // Graceful degradation: Continue even if counting fails
  }

  // 3. Persist Log (Async/Background but safe)
  // strict "await" ensures data safety, remove await if extreme throughput needed (and use queue)
  try {
    await prisma.activityLog.create({
      data: {
        clientId: client.id,
        endpoint,
        ip,
      },
    });
  } catch (err) {
    app.log.error(err, "DB error persisting log");
    // If DB is down, we might want to return 500 or just 202 and log error.
    // For now, let's return 500 to signal failure to client unless we have a queue.
    // But original code was fire-and-forget.
    // I will return 200 but log error, mimicking "Accepted".
  }

  return { status: "ok" };
});

