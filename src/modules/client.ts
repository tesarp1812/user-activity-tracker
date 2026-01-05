import { app } from "../app";
import { prisma } from "../infra/prisma";
import { hashKey } from "../utils/crypto";
import { randomUUID } from "crypto";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

app.post("/api/register", async (req, res) => {
  const parse = registerSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).send(parse.error);
  }

  const { name, email } = parse.data;

  const apiKey = randomUUID();
  // Use deterministic hash for lookup capability
  const hashedKey = hashKey(apiKey);

  try {
    const client = await prisma.client.create({
      data: {
        name,
        email,
        apiKey: hashedKey,
      },
    });

    return {
      client_id: client.id,
      api_key: apiKey, // only sent once
    };
  } catch (err) {
    app.log.error(err);
    return res.status(500).send({ message: "Failed to register client" });
  }
});

