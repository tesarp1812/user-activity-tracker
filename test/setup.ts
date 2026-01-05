import { prisma } from "../src/infra/prisma";
import { redis } from "../src/infra/redis";

export async function cleanup() {
  await prisma.activityLog.deleteMany();
  await prisma.client.deleteMany();
  await redis.flushall();
}

export async function teardown() {
  await prisma.$disconnect();
  await redis.quit();
}
