"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = eventsModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function eventsModule(app) {
    app.get("/events", async () => {
        const events = await prisma_1.prisma.event.findMany({
            orderBy: [{ isActive: "desc" }, { startsAt: "asc" }],
        });
        return { events };
    });
    app.get("/events/active", async () => {
        const now = new Date();
        const active = await prisma_1.prisma.event.findMany({
            where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
            orderBy: { startsAt: "asc" },
        });
        return { events: active };
    });
    app.get("/events/:slug", async (request, reply) => {
        const { slug } = zod_1.z.object({ slug: zod_1.z.string() }).parse(request.params);
        const event = await prisma_1.prisma.event.findUnique({ where: { slug } });
        if (!event)
            return reply.code(404).send({ error: "Evento não encontrado" });
        return { event };
    });
    app.post("/events/:id/join", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const event = await prisma_1.prisma.event.findUnique({ where: { id } });
        if (!event)
            return reply.code(404).send({ error: "Evento não encontrado" });
        await prisma_1.prisma.notification.create({
            data: {
                userId: request.user.id,
                type: "event_join",
                title: `Inscrição em ${event.name}`,
                message: "Entrada registrada. Boa sorte!",
            },
        });
        reply.send({ joined: true });
    });
}
//# sourceMappingURL=events.js.map