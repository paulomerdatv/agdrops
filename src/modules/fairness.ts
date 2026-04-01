import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { hashSeed } from "../utils/fairness";
import { z } from "zod";

export default async function fairnessModule(app: FastifyInstance) {
  app.get("/fairness", async () => {
    const cases = await prisma.case.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, hyperDropChance: true },
    });
    return {
      message: "Transparência: todas as aberturas registram seed servidor + cliente.",
      cases,
    };
  });

  app.get("/fairness/cases/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const caseData = await prisma.case.findUnique({
      where: { id },
      include: { caseItems: { include: { item: true } } },
    });
    if (!caseData) return reply.code(404).send({ error: "Caixa não encontrada" });
    return {
      id: caseData.id,
      name: caseData.name,
      odds: caseData.caseItems.map((ci) => ({
        itemId: ci.itemId,
        item: ci.item,
        weight: ci.dropWeight,
      })),
      hyperDropChance: caseData.hyperDropChance,
    };
  });

  app.get("/fairness/opening/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const opening = await prisma.opening.findUnique({
      where: { id },
      include: { case: true, resultItem: true, user: true },
    });
    if (!opening) return reply.code(404).send({ error: "Abertura não encontrada" });
    return {
      opening,
      verify: {
        serverSeedHash: opening.serverSeedHash,
        recomputeHash: opening.serverSeedReveal
          ? hashSeed(opening.serverSeedReveal)
          : null,
      },
    };
  });
}
