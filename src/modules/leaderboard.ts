import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";

export default async function leaderboardModule(app: FastifyInstance) {
  app.get("/leaderboard", async () => {
    const topXp = await prisma.user.findMany({
      orderBy: [{ level: "desc" }, { xp: "desc" }],
      take: 20,
      select: { id: true, username: true, level: true, xp: true, avatarUrl: true },
    });
    return { xp: topXp };
  });

  app.get("/leaderboard/openings", async () => {
    const data = await prisma.opening.groupBy({
      by: ["userId"],
      _count: true,
      orderBy: { _count: { userId: "desc" } },
      take: 20,
    });
    const users = await prisma.user.findMany({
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
    const top = await prisma.user.findMany({
      orderBy: { xp: "desc" },
      take: 20,
      select: { id: true, username: true, xp: true },
    });
    return { streaks: top };
  });

  app.get("/leaderboard/rare-drops", async () => {
    const rareOpenings = await prisma.opening.findMany({
      where: { resultItem: { rarity: { in: ["Covert", "Classified", "Legendary"] } } },
      orderBy: { openedAt: "desc" },
      take: 30,
      include: { resultItem: true, user: true, case: true },
    });
    return { rare: rareOpenings };
  });
}
