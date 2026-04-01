import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function battlePassModule(app: FastifyInstance) {
  app.get(
    "/battle-pass",
    { preHandler: [app.authenticate] },
    async (request) => {
      const season = await prisma.battlePassSeason.findFirst({
        where: { isActive: true },
        include: { rewards: true },
        orderBy: { startsAt: "desc" },
      });
      const progress = season
        ? await prisma.userBattlePass.upsert({
            where: { userId_seasonId: { userId: request.user!.id, seasonId: season.id } },
            update: {},
            create: { userId: request.user!.id, seasonId: season.id },
          })
        : null;
      return { season, progress };
    }
  );

  app.get("/battle-pass/rewards", async () => {
    const season = await prisma.battlePassSeason.findFirst({
      where: { isActive: true },
      include: { rewards: true },
      orderBy: { startsAt: "desc" },
    });
    return { rewards: season?.rewards ?? [] };
  });

  app.post(
    "/battle-pass/claim/:rewardId",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { rewardId } = z.object({ rewardId: z.string() }).parse(request.params);
      const reward = await prisma.battlePassReward.findUnique({ where: { id: rewardId } });
      if (!reward) return reply.code(404).send({ error: "Recompensa não encontrada" });
      await prisma.notification.create({
        data: {
          userId: request.user!.id,
          type: "battle-pass",
          title: "Recompensa resgatada",
          message: `Você resgatou ${reward.rewardType}`,
        },
      });
      reply.send({ claimed: true });
    }
  );
}
