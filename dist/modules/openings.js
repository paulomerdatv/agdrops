"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = openingsModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function openingsModule(app) {
    app.get("/openings/history", { preHandler: [app.authenticate] }, async (request) => {
        const history = await prisma_1.prisma.opening.findMany({
            where: { userId: request.user.id },
            orderBy: { openedAt: "desc" },
            include: { case: true, resultItem: true },
            take: 100,
        });
        return { history };
    });
    app.get("/openings/:id", async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const opening = await prisma_1.prisma.opening.findUnique({
            where: { id },
            include: { user: true, case: true, resultItem: true },
        });
        if (!opening)
            return reply.code(404).send({ error: "Abertura não encontrada" });
        return { opening };
    });
    app.get("/openings/recent", async () => {
        const items = await prisma_1.prisma.opening.findMany({
            orderBy: { openedAt: "desc" },
            take: 30,
            include: { user: true, case: true, resultItem: true },
        });
        return { recent: items };
    });
    app.get("/openings/biggest", async () => {
        const items = await prisma_1.prisma.opening.findMany({
            orderBy: { resultItem: { baseValue: "desc" } },
            take: 10,
            include: { user: true, case: true, resultItem: true },
        });
        return { biggest: items };
    });
}
//# sourceMappingURL=openings.js.map