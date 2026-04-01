"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = inventoryModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function inventoryModule(app) {
    app.get("/inventory", { preHandler: [app.authenticate] }, async (request) => {
        const items = await prisma_1.prisma.inventory.findMany({
            where: { userId: request.user.id },
            include: { item: true, case: true, opening: true },
            orderBy: { acquiredAt: "desc" },
            take: 200,
        });
        return { inventory: items };
    });
    app.get("/inventory/:itemId", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { itemId } = zod_1.z.object({ itemId: zod_1.z.string() }).parse(request.params);
        const inv = await prisma_1.prisma.inventory.findFirst({
            where: { id: itemId, userId: request.user.id },
            include: { item: true, case: true, opening: true },
        });
        if (!inv)
            return reply.code(404).send({ error: "Item não encontrado" });
        return { item: inv };
    });
    app.post("/inventory/:itemId/equip", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { itemId } = zod_1.z.object({ itemId: zod_1.z.string() }).parse(request.params);
        const updated = await prisma_1.prisma.inventory.updateMany({
            where: { id: itemId, userId: request.user.id },
            data: { isEquipped: true },
        });
        if (!updated.count)
            return reply.code(404).send({ error: "Item não encontrado" });
        reply.send({ equipped: true });
    });
    app.post("/inventory/:itemId/favorite", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { itemId } = zod_1.z.object({ itemId: zod_1.z.string() }).parse(request.params);
        const updated = await prisma_1.prisma.inventory.updateMany({
            where: { id: itemId, userId: request.user.id },
            data: { isFavorite: true },
        });
        if (!updated.count)
            return reply.code(404).send({ error: "Item não encontrado" });
        reply.send({ favorite: true });
    });
    app.post("/inventory/:itemId/archive", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { itemId } = zod_1.z.object({ itemId: zod_1.z.string() }).parse(request.params);
        const updated = await prisma_1.prisma.inventory.updateMany({
            where: { id: itemId, userId: request.user.id },
            data: { status: "archived" },
        });
        if (!updated.count)
            return reply.code(404).send({ error: "Item não encontrado" });
        reply.send({ archived: true });
    });
    app.get("/inventory/stats/summary", { preHandler: [app.authenticate] }, async (request) => {
        const [total, favorites] = await Promise.all([
            prisma_1.prisma.inventory.count({ where: { userId: request.user.id } }),
            prisma_1.prisma.inventory.count({
                where: { userId: request.user.id, isFavorite: true },
            }),
        ]);
        return { total, favorites };
    });
}
//# sourceMappingURL=inventory.js.map