import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function notificationsModule(app: FastifyInstance) {
  app.get(
    "/notifications",
    { preHandler: [app.authenticate] },
    async (request) => {
      const notifications = await prisma.notification.findMany({
        where: { userId: request.user!.id },
        orderBy: { createdAt: "desc" },
        take: 50,
      });
      return { notifications };
    }
  );

  app.post(
    "/notifications/read-all",
    { preHandler: [app.authenticate] },
    async (request) => {
      await prisma.notification.updateMany({
        where: { userId: request.user!.id },
        data: { isRead: true },
      });
      return { read: true };
    }
  );

  app.post(
    "/notifications/:id/read",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { id } = z.object({ id: z.string() }).parse(request.params);
      const updated = await prisma.notification.updateMany({
        where: { id, userId: request.user!.id },
        data: { isRead: true },
      });
      if (!updated.count) return reply.code(404).send({ error: "Notificação não encontrada" });
      return { read: true };
    }
  );
}
