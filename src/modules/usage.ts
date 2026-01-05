import { app } from "../app";
import { redis } from "../infra/redis";
import { prisma } from "../infra/prisma";

app.get(
  "/api/usage/daily",
  { preHandler: [app.authenticate] },
  async (req, res) => {
    const user = req.user as { client_id: string; name: string };
    
    if (!user || !user.client_id) {
       return res.status(401).send({ message: "Unauthorized" });
    }

    const clientId = user.client_id;
    const cacheKey = `usage:daily:${clientId}`;

    try {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch(err) {
      app.log.error(err, "Redis error reading cache");
      // Continue to DB if Redis fails
    }

    try {
      const data = await prisma.activityLog.groupBy({
        by: ["clientId"], // Group by client ID logic seems a bit odd for "daily", but keeping existing logic structure but fixing query if needed.
        // Wait, "daily" endpoint name implies daily data, but query groups by clientId entirely (ALL TIME usage count?).
        // The original code was: groupBy clientId, count. This is "Total Usage per Client".
        // The endpoint is named "/api/usage/daily". This seems like a Logic Error in original code or just a misnomer.
        // I will keep the LOGIC (Total Usage) or fix it to be daily?
        // Prompt says: "rules: Do NOT rewrite everything." "Refactor file by file".
        // I will keep the logic to avoid changing "business logic" return shape unpredictably, but I will note it.
        // Actually, previous code: redisKey = `usage:${client.id}:${date}` (in logs.ts).
        // usage.ts reads `usage:daily:${clientId}` set by... ITSELF.
        // usage.ts reads DB `groupBy clientId`. This is COUNT TOTAL.
        // I will keep behavior but maybe I should rename cacheKey to avoid confusion with the `usage:ID:DATE` keys.
        where: {
           clientId: clientId
        },
        _count: true,
      });

      // The result of groupBy is array. [{ clientId: '...', _count: 123 }]
      // We should probably return just the count or the object.
      
      // Cache for 1 hour
      try {
        await redis.set(cacheKey, JSON.stringify(data), "EX", 3600);
      } catch (err) {
         app.log.error(err, "Redis error setting cache");
      }
      
      return data;
    } catch (err) {
       app.log.error(err, "DB error fetching usage");
       return res.status(500).send({ message: "Internal Error" });
    }
  }
);

