import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function eventsModule(app: FastifyInstance) {
  app.get("/events", async () => {
    const events = await prisma.event.findMany({
      orderBy: [{ isActive: "desc" }, { startsAt: "asc" }],
    });
    return { events };
  });

  app.get("/events/active", async () => {
    const now = new Date();
    const active = await prisma.event.findMany({
      where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      orderBy: { startsAt: "asc" },
    });
    return { events: active };
  });

  app.get("/events/:slug", async (request, reply) => {
    const { slug } = z.object({ slug: z.string() }).parse(request.params);
    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event) return reply.code(404).send({ error: "Evento não encontrado" });
    return { event };
  });

  app.post(
    "/events/:id/join",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { id } = z.object({ id: z.string() }).parse(request.params);
      const event = await prisma.event.findUnique({ where: { id } });
      if (!event) return reply.code(404).send({ error: "Evento não encontrado" });
      await prisma.notification.create({
        data: {
          userId: request.user!.id,
          type: "event_join",
          title: `Inscrição em ${event.name}`,
          message: "Entrada registrada. Boa sorte!",
        },
      });
      reply.send({ joined: true });
    }
  );
}
