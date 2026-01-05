import { app } from "./app";
import { config } from "./config";
import "./modules/client";
import "./modules/logs";
import "./modules/usage";
import "./modules/auth"; // We will create this
import { redis } from "./infra/redis";
import { prisma } from "./infra/prisma";

const start = async () => {
  try {
    await app.listen({ port: config.PORT, host: '0.0.0.0' });
    console.log(`Server listening on ${config.PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

const shutdown = async () => {
  console.log("Shutting down...");
  await app.close();
  await redis.quit();
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start();

