import Fastify from "fastify";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { config } from "./config";

export const app = Fastify({
  logger: config.NODE_ENV === "development",
  disableRequestLogging: config.NODE_ENV === "production",
});

app.register(jwt, {
  secret: config.JWT_SECRET,
});

app.register(rateLimit, {
  max: 1000,
  timeWindow: "1 hour",
  redis: null, // We will update this to use Redis later if needed, effectively local for now or custom in middleware
});

// Global Error Handler
app.setErrorHandler((error, request, reply) => {
  app.log.error(error);
  reply.status(500).send({ error: "Internal Server Error" });
});

app.decorate("authenticate", async (req: any, res: any) => {
  try {
    await req.jwtVerify();
  } catch (err) {
    res.send(err);
  }
});
