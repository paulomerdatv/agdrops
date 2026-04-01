"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = upgradeModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function upgradeModule(app) {
    app.post("/upgrade/preview", { preHandler: [app.authenticate] }, async (request, reply) => {
        const body = zod_1.z
            .object({
            sourceInventoryId: zod_1.z.string(),
            targetItemId: zod_1.z.string(),
        })
            .parse(request.body);
        const [inv, target] = await Promise.all([
            prisma_1.prisma.inventory.findFirst({
                where: { id: body.sourceInventoryId, userId: request.user.id },
                include: { item: true },
            }),
            prisma_1.prisma.item.findUnique({ where: { id: body.targetItemId } }),
        ]);
        if (!inv || !target)
            return reply.code(404).send({ error: "Item inválido para upgrade" });
        const chance = computeChance(inv.item.baseValue ?? 1, target.baseValue ?? 1);
        return { successChance: chance };
    });
    app.post("/upgrade/execute", { preHandler: [app.authenticate] }, async (request, reply) => {
        const body = zod_1.z
            .object({
            sourceInventoryId: zod_1.z.string(),
            targetItemId: zod_1.z.string(),
        })
            .parse(request.body);
        const [inv, target] = await Promise.all([
            prisma_1.prisma.inventory.findFirst({
                where: { id: body.sourceInventoryId, userId: request.user.id },
                include: { item: true },
            }),
            prisma_1.prisma.item.findUnique({ where: { id: body.targetItemId } }),
        ]);
        if (!inv || !target)
            return reply.code(404).send({ error: "Item inválido para upgrade" });
        const chance = computeChance(inv.item.baseValue ?? 1, target.baseValue ?? 1);
        const roll = Math.random();
        const success = roll <= chance;
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.upgradeHistory.create({
                data: {
                    userId: request.user.id,
                    sourceInventoryId: inv.id,
                    targetItemId: target.id,
                    successChance: chance,
                    result: success ? "success" : "fail",
                },
            });
            await tx.inventory.update({
                where: { id: inv.id },
                data: {
                    status: success ? "upgraded" : "active",
                    itemId: success ? target.id : inv.itemId,
                },
            });
        });
        reply.send({ success, chance });
    });
    app.get("/upgrade/history", { preHandler: [app.authenticate] }, async (request) => {
        const history = await prisma_1.prisma.upgradeHistory.findMany({
            where: { userId: request.user.id },
            orderBy: { createdAt: "desc" },
            include: { sourceItem: { include: { item: true } }, targetItem: true },
            take: 50,
        });
        return { history };
    });
}
function computeChance(sourceValue, targetValue) {
    const ratio = sourceValue / Math.max(targetValue, 1);
    const capped = Math.min(Math.max(ratio, 0.05), 0.9);
    return Number(capped.toFixed(2));
}
//# sourceMappingURL=upgrade.js.map