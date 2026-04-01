"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = missionsModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function missionsModule(app) {
    app.get("/missions", async () => {
        const missions = await prisma_1.prisma.mission.findMany({
            where: { isActive: true },
            orderBy: { startsAt: "asc" },
        });
        return { missions };
    });
    app.get("/missions/daily", async () => {
        const missions = await prisma_1.prisma.mission.findMany({
            where: { isActive: true, missionType: "daily_login" },
        });
        return { missions };
    });
    app.get("/missions/weekly", async () => {
        const missions = await prisma_1.prisma.mission.findMany({
            where: { isActive: true, missionType: "open_cases" },
        });
        return { missions };
    });
    app.post("/missions/:id/claim", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const mission = await prisma_1.prisma.mission.findUnique({ where: { id } });
        if (!mission)
            return reply.code(404).send({ error: "Missão não encontrada" });
        const userMission = await prisma_1.prisma.userMission.upsert({
            where: { userId_missionId: { userId: request.user.id, missionId: id } },
            update: { isClaimed: true, isCompleted: true },
            create: {
                userId: request.user.id,
                missionId: id,
                progress: mission.goalValue,
                isCompleted: true,
                isClaimed: true,
            },
        });
        await prisma_1.prisma.user.update({
            where: { id: request.user.id },
            data: { xp: { increment: mission.xpReward }, coins: { increment: mission.coinReward } },
        });
        reply.send({ claimed: true, mission: userMission });
    });
}
//# sourceMappingURL=missions.js.map