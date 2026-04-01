"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = tradeModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function tradeModule(app) {
    app.post("/trade/create", { preHandler: [app.authenticate] }, async (request, reply) => {
        const body = zod_1.z
            .object({
            receiverId: zod_1.z.string(),
            inventoryIds: zod_1.z.array(zod_1.z.string()).min(1),
        })
            .parse(request.body);
        const trade = await prisma_1.prisma.trade.create({
            data: {
                senderId: request.user.id,
                receiverId: body.receiverId,
                status: "pending",
            },
        });
        await prisma_1.prisma.tradeItem.createMany({
            data: body.inventoryIds.map((invId) => ({
                tradeId: trade.id,
                inventoryId: invId,
                ownerId: request.user.id,
                side: "sender",
            })),
        });
        reply.send({ tradeId: trade.id });
    });
    app.post("/trade/:id/accept", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const trade = await prisma_1.prisma.trade.findUnique({ where: { id } });
        if (!trade || trade.receiverId !== request.user.id) {
            return reply.code(404).send({ error: "Troca não encontrada" });
        }
        await prisma_1.prisma.trade.update({ where: { id }, data: { status: "accepted" } });
        reply.send({ accepted: true });
    });
    app.post("/trade/:id/cancel", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        await prisma_1.prisma.trade.updateMany({
            where: {
                id,
                OR: [{ senderId: request.user.id }, { receiverId: request.user.id }],
            },
            data: { status: "cancelled" },
        });
        reply.send({ cancelled: true });
    });
}
//# sourceMappingURL=trade.js.map