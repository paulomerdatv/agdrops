"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = leaderboardModule;
const prisma_1 = require("../lib/prisma");
async function leaderboardModule(app) {
    app.get("/leaderboard", async () => {
        const topXp = await prisma_1.prisma.user.findMany({
            orderBy: [{ level: "desc" }, { xp: "desc" }],
            take: 20,
            select: { id: true, username: true, level: true, xp: true, avatarUrl: true },
        });
        return { xp: topXp };
    });
    app.get("/leaderboard/openings", async () => {
        const data = await prisma_1.prisma.opening.groupBy({
            by: ["userId"],
            _count: true,
            orderBy: { _count: { userId: "desc" } },
            take: 20,
        });
        const users = await prisma_1.prisma.user.findMany({
            where: { id: { in: data.map((d) => d.userId) } },
            select: { id: true, username: true, avatarUrl: true },
        });
        return {
            openings: data.map((d) => ({
                userId: d.userId,
                opens: d._count,
                user: users.find((u) => u.id === d.userId),
            })),
        };
    });
    app.get("/leaderboard/streaks", async () => {
        // Placeholder: without streak table, use XP streak approximation
        const top = await prisma_1.prisma.user.findMany({
            orderBy: { xp: "desc" },
            take: 20,
            select: { id: true, username: true, xp: true },
        });
        return { streaks: top };
    });
    app.get("/leaderboard/rare-drops", async () => {
        const rareOpenings = await prisma_1.prisma.opening.findMany({
            where: { resultItem: { rarity: { in: ["Covert", "Classified", "Legendary"] } } },
            orderBy: { openedAt: "desc" },
            take: 30,
            include: { resultItem: true, user: true, case: true },
        });
        return { rare: rareOpenings };
    });
}
//# sourceMappingURL=leaderboard.js.map