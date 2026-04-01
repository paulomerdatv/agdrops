import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function openingsModule(app: FastifyInstance) {
  app.get(
    "/openings/history",
    { preHandler: [app.authenticate] },
    async (request) => {
      const history = await prisma.opening.findMany({
        where: { userId: request.user!.id },
        orderBy: { openedAt: "desc" },
        include: { case: true, resultItem: true },
        take: 100,
      });
      return { history };
    }
  );

  app.get("/openings/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const opening = await prisma.opening.findUnique({
      where: { id },
      include: { user: true, case: true, resultItem: true },
    });
    if (!opening) return reply.code(404).send({ error: "Abertura não encontrada" });
    return { opening };
  });

  app.get("/openings/recent", async () => {
    const items = await prisma.opening.findMany({
      orderBy: { openedAt: "desc" },
      take: 30,
      include: { user: true, case: true, resultItem: true },
    });
    return { recent: items };
  });

  app.get("/openings/biggest", async () => {
    const items = await prisma.opening.findMany({
      orderBy: { resultItem: { baseValue: "desc" } },
      take: 10,
      include: { user: true, case: true, resultItem: true },
    });
    return { biggest: items };
  });
}
