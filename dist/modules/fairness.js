"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = fairnessModule;
const prisma_1 = require("../lib/prisma");
const fairness_1 = require("../utils/fairness");
const zod_1 = require("zod");
async function fairnessModule(app) {
    app.get("/fairness", async () => {
        const cases = await prisma_1.prisma.case.findMany({
            where: { isActive: true },
            select: { id: true, name: true, slug: true, hyperDropChance: true },
        });
        return {
            message: "Transparência: todas as aberturas registram seed servidor + cliente.",
            cases,
        };
    });
    app.get("/fairness/cases/:id", async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const caseData = await prisma_1.prisma.case.findUnique({
            where: { id },
            include: { caseItems: { include: { item: true } } },
        });
        if (!caseData)
            return reply.code(404).send({ error: "Caixa não encontrada" });
        return {
            id: caseData.id,
            name: caseData.name,
            odds: caseData.caseItems.map((ci) => ({
                itemId: ci.itemId,
                item: ci.item,
                weight: ci.dropWeight,
            })),
            hyperDropChance: caseData.hyperDropChance,
        };
    });
    app.get("/fairness/opening/:id", async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const opening = await prisma_1.prisma.opening.findUnique({
            where: { id },
            include: { case: true, resultItem: true, user: true },
        });
        if (!opening)
            return reply.code(404).send({ error: "Abertura não encontrada" });
        return {
            opening,
            verify: {
                serverSeedHash: opening.serverSeedHash,
                recomputeHash: opening.serverSeedReveal
                    ? (0, fairness_1.hashSeed)(opening.serverSeedReveal)
                    : null,
            },
        };
    });
}
//# sourceMappingURL=fairness.js.map