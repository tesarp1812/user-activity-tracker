import { app } from "../app";
import { prisma } from "../infra/prisma";
import { hashKey } from "../utils/crypto";
import { z } from "zod";

const authSchema = z.object({
  api_key: z.string().min(1),
});

app.post("/api/auth", async (req, res) => {
  const parse = authSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).send(parse.error);
  }

  const { api_key } = parse.data;
  const hashedKey = hashKey(api_key);

  const client = await prisma.client.findFirst({
    where: { apiKey: hashedKey },
  });

  if (!client) {
    return res.status(401).send({ message: "Invalid API Key" });
  }

  const token = app.jwt.sign({
    client_id: client.id,
    name: client.name,
  });

  return { token };
});
