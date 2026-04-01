import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";
import { applyHyperDrop, generateServerSeed, hashSeed, pickByWeight } from "../utils/fairness";

export default async function casesModule(app: FastifyInstance) {
  app.get("/cases", async (_request, _reply) => {
    const cases = await prisma.case.findMany({
      where: { isActive: true },
      include: {
        caseItems: {
          include: { item: true },
          orderBy: { displayOrder: "asc" },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    });
    return { cases };
  });

  app.get("/cases/featured", async () => {
    const cases = await prisma.case.findMany({
      where: { isActive: true, isFeatured: true },
      take: 8,
      orderBy: { updatedAt: "desc" },
    });
    return { cases };
  });

  app.get("/cases/:slug", async (request, reply) => {
    const { slug } = z.object({ slug: z.string() }).parse(request.params);
    const caseData = await prisma.case.findUnique({
      where: { slug },
      include: {
        caseItems: {
          include: { item: true },
          orderBy: { displayOrder: "asc" },
        },
      },
    });
    if (!caseData) return reply.code(404).send({ error: "Caixa não encontrada" });
    return { case: caseData };
  });

  app.get("/cases/:id/preview-drops", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const caseItems = await prisma.caseItem.findMany({
      where: { caseId: id },
      orderBy: { displayOrder: "asc" },
      include: { item: true },
    });
    if (!caseItems.length) return reply.code(404).send({ error: "Sem drops" });
    return { drops: caseItems };
  });

  app.get("/cases/:id/stats", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const [count, recent, totals] = await Promise.all([
      prisma.opening.count({ where: { caseId: id } }),
      prisma.opening.findMany({
        where: { caseId: id },
        orderBy: { openedAt: "desc" },
        take: 20,
        include: { resultItem: true },
      }),
      prisma.opening.groupBy({
        by: ["resultItemId"],
        where: { caseId: id },
        _count: true,
      }),
    ]);
    const mostDropped = totals.sort((a, b) => b._count - a._count)[0];
    return {
      totalOpens: count,
      last20: recent,
      mostDroppedItemId: mostDropped?.resultItemId,
    };
  });

  app.post(
    "/cases/:id/open",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { id } = z.object({ id: z.string() }).parse(request.params);
      const bodySchema = z.object({
        clientSeed: z.string().default("user"),
      });
      const { clientSeed } = bodySchema.parse(request.body ?? {});

      const caseData = await prisma.case.findUnique({
        where: { id },
        include: {
          caseItems: {
            include: { item: true },
            orderBy: { displayOrder: "asc" },
          },
        },
      });
      if (!caseData) return reply.code(404).send({ error: "Caixa não encontrada" });
      if (!caseData.isActive) return reply.code(400).send({ error: "Caixa desativada" });

      const user = await prisma.user.findUnique({ where: { id: request.user!.id } });
      if (!user) return reply.code(401).send({ error: "Usuário não encontrado" });
      if (user.coins < caseData.priceVirtual) {
        return reply.code(402).send({ error: "Saldo insuficiente" });
      }

      const { triggered: hyperTrigger, multiplier } = applyHyperDrop(caseData);
      const filtered = hyperTrigger
        ? caseData.caseItems.filter(
            (ci) => (ci.item.baseValue ?? 0) >= caseData.priceVirtual * multiplier
          )
        : caseData.caseItems;
      const candidates = filtered.length ? filtered : caseData.caseItems;
      if (!candidates.length) {
        return reply.code(400).send({ error: "Caixa sem itens configurados" });
      }

      const nonce = Math.floor(Math.random() * 1_000_000);
      const serverSeed = generateServerSeed();
      const serverSeedHash = hashSeed(serverSeed);
      const drop = pickByWeight(candidates as any, clientSeed, nonce);
      if (!drop) {
        return reply.code(500).send({ error: "Falha ao sortear item" });
      }

      const opening = await prisma.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: { coins: { decrement: caseData.priceVirtual }, xp: { increment: 15 } },
        });

        const openingRecord = await tx.opening.create({
          data: {
            userId: user.id,
            caseId: caseData.id,
            resultItemId: drop.itemId,
            serverSeedHash,
            serverSeedReveal: serverSeed,
            clientSeed,
            nonce,
            hyperDropApplied: hyperTrigger,
          },
        });

        await tx.inventory.create({
          data: {
            userId: user.id,
            itemId: drop.itemId,
            sourceCaseId: caseData.id,
            openingId: openingRecord.id,
            floatValue: Math.random(),
            patternSeed: Math.floor(Math.random() * 10_000),
          },
        });

        return { opening: openingRecord, user: updatedUser };
      });

      return {
        opening: opening.opening,
        drop: drop.item,
        hyperDrop: hyperTrigger,
        serverSeedHash,
        serverSeedReveal: serverSeed,
        clientSeed,
        nonce,
      };
    }
  );
}
