import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function tradeModule(app: FastifyInstance) {
  app.post(
    "/trade/create",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const body = z
        .object({
          receiverId: z.string(),
          inventoryIds: z.array(z.string()).min(1),
        })
        .parse(request.body);

      const trade = await prisma.trade.create({
        data: {
          senderId: request.user!.id,
          receiverId: body.receiverId,
          status: "pending",
        },
      });

      await prisma.tradeItem.createMany({
        data: body.inventoryIds.map((invId) => ({
          tradeId: trade.id,
          inventoryId: invId,
          ownerId: request.user!.id,
          side: "sender",
        })),
      });

      reply.send({ tradeId: trade.id });
    }
  );

  app.post(
    "/trade/:id/accept",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { id } = z.object({ id: z.string() }).parse(request.params);
      const trade = await prisma.trade.findUnique({ where: { id } });
      if (!trade || trade.receiverId !== request.user!.id) {
        return reply.code(404).send({ error: "Troca não encontrada" });
      }
      await prisma.trade.update({ where: { id }, data: { status: "accepted" } });
      reply.send({ accepted: true });
    }
  );

  app.post(
    "/trade/:id/cancel",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { id } = z.object({ id: z.string() }).parse(request.params);
      await prisma.trade.updateMany({
        where: {
          id,
          OR: [{ senderId: request.user!.id }, { receiverId: request.user!.id }],
        },
        data: { status: "cancelled" },
      });
      reply.send({ cancelled: true });
    }
  );
}
