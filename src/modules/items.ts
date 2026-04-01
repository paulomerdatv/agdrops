import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function itemsModule(app: FastifyInstance) {
  app.get("/items", async (request) => {
    const query = z
      .object({
        rarity: z.string().optional(),
        collection: z.string().optional(),
        search: z.string().optional(),
        limit: z.coerce.number().min(1).max(100).default(50),
      })
      .parse(request.query);

    const items = await prisma.item.findMany({
      where: {
        rarity: query.rarity,
        collection: query.collection,
        name: query.search
          ? { contains: query.search, mode: "insensitive" }
          : undefined,
      },
      take: query.limit,
      orderBy: { rarity: "desc" },
    });
    return { items };
  });

  app.get("/items/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const item = await prisma.item.findUnique({ where: { id } });
    if (!item) return reply.code(404).send({ error: "Item não encontrado" });
    return { item };
  });

  app.get("/items/rarities", async () => {
    const rarities = await prisma.item.groupBy({ by: ["rarity"], _count: true });
    return { rarities };
  });

  app.get("/items/collections", async () => {
    const collections = await prisma.item.groupBy({
      by: ["collection"],
      _count: true,
    });
    return { collections };
  });
}
