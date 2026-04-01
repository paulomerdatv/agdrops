"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = socialModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function socialModule(app) {
    app.get("/friends", { preHandler: [app.authenticate] }, async (request) => {
        const userId = request.user.id;
        const friends = await prisma_1.prisma.friend.findMany({
            where: {
                OR: [{ requesterId: userId }, { receiverId: userId }],
            },
            include: {
                requester: { select: { id: true, username: true, avatarUrl: true } },
                receiver: { select: { id: true, username: true, avatarUrl: true } },
            },
        });
        return { friends };
    });
    app.post("/friends/request", { preHandler: [app.authenticate] }, async (request, reply) => {
        const bodySchema = zod_1.z.object({ userId: zod_1.z.string() });
        const { userId } = bodySchema.parse(request.body);
        if (userId === request.user.id) {
            return reply.code(400).send({ error: "Não é possível adicionar a si mesmo" });
        }
        const existing = await prisma_1.prisma.friend.findFirst({
            where: {
                OR: [
                    { requesterId: request.user.id, receiverId: userId },
                    { requesterId: userId, receiverId: request.user.id },
                ],
            },
        });
        if (existing)
            return reply.code(409).send({ error: "Solicitação já existe" });
        const friend = await prisma_1.prisma.friend.create({
            data: {
                requesterId: request.user.id,
                receiverId: userId,
                status: "pending",
            },
        });
        reply.send({ friend });
    });
    app.post("/friends/:id/accept", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const updated = await prisma_1.prisma.friend.updateMany({
            where: { id, receiverId: request.user.id },
            data: { status: "accepted" },
        });
        if (!updated.count)
            return reply.code(404).send({ error: "Solicitação não encontrada" });
        reply.send({ accepted: true });
    });
    app.delete("/friends/:id", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        await prisma_1.prisma.friend.deleteMany({
            where: {
                id,
                OR: [{ requesterId: request.user.id }, { receiverId: request.user.id }],
            },
        });
        reply.send({ removed: true });
    });
    app.get("/social/feed", async () => {
        const feed = await prisma_1.prisma.opening.findMany({
            orderBy: { openedAt: "desc" },
            take: 25,
            include: { user: true, resultItem: true, case: true },
        });
        return { feed };
    });
    app.post("/social/post-highlight", { preHandler: [app.authenticate] }, async (request) => {
        const body = zod_1.z
            .object({
            openingId: zod_1.z.string(),
            message: zod_1.z.string().max(140).optional(),
        })
            .parse(request.body);
        await prisma_1.prisma.notification.create({
            data: {
                userId: request.user.id,
                type: "highlight",
                title: "Highlight publicado",
                message: body.message ?? "Drop destacado",
            },
        });
        return { posted: true };
    });
}
//# sourceMappingURL=social.js.map