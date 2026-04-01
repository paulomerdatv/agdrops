import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function adminModule(app: FastifyInstance) {
  app.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/admin")) {
      await app.authenticate(request as any, reply as any);
      const role = (request as any).user?.role;
      if (role !== "admin") {
        return reply.code(403).send({ error: "Acesso restrito" });
      }
    }
  });

  app.get("/admin/stats", async () => {
    const [users, cases, items, openings] = await Promise.all([
      prisma.user.count(),
      prisma.case.count(),
      prisma.item.count(),
      prisma.opening.count(),
    ]);
    return { users, cases, items, openings };
  });

  app.get("/admin/users", async () => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, username: true, role: true, isBanned: true },
    });
    return { users };
  });

  app.patch("/admin/users/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({ role: z.string().optional(), isBanned: z.boolean().optional() })
      .parse(request.body);
    const user = await prisma.user.update({
      where: { id: params.id },
      data: body,
      select: { id: true, username: true, role: true, isBanned: true },
    });
    reply.send({ user });
  });

  app.get("/admin/cases", async () => {
    const cases = await prisma.case.findMany({ include: { caseItems: true } });
    return { cases };
  });

  app.post("/admin/cases", async (request) => {
    const body = z
      .object({
        name: z.string(),
        slug: z.string(),
        description: z.string().optional(),
        imageUrl: z.string().optional(),
        bannerUrl: z.string().optional(),
        priceVirtual: z.number().int(),
        rarityTheme: z.string().optional(),
        isActive: z.boolean().default(true),
        isFeatured: z.boolean().default(false),
        hyperDropChance: z.number().min(0).max(1).default(0.02),
      })
      .parse(request.body);
    const created = await prisma.case.create({ data: body });
    return { case: created };
  });

  app.patch("/admin/cases/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        name: z.string().optional(),
        description: z.string().optional(),
        imageUrl: z.string().optional(),
        bannerUrl: z.string().optional(),
        priceVirtual: z.number().int().optional(),
        rarityTheme: z.string().optional(),
        isActive: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        hyperDropChance: z.number().min(0).max(1).optional(),
      })
      .parse(request.body);
    const updated = await prisma.case.update({ where: { id: params.id }, data: body });
    reply.send({ case: updated });
  });

  app.delete("/admin/cases/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    await prisma.case.delete({ where: { id: params.id } });
    reply.send({ deleted: true });
  });

  app.get("/admin/items", async () => {
    const items = await prisma.item.findMany({ orderBy: { createdAt: "desc" } });
    return { items };
  });

  app.post("/admin/items", async (request) => {
    const body = z
      .object({
        name: z.string(),
        weaponType: z.string().optional(),
        skinName: z.string().optional(),
        rarity: z.string(),
        collection: z.string().optional(),
        imageUrl: z.string().optional(),
        baseValue: z.number().optional(),
        isSpecial: z.boolean().optional(),
      })
      .parse(request.body);
    const item = await prisma.item.create({ data: body });
    return { item };
  });

  app.patch("/admin/items/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        name: z.string().optional(),
        rarity: z.string().optional(),
        collection: z.string().optional(),
        imageUrl: z.string().optional(),
        baseValue: z.number().optional(),
        isSpecial: z.boolean().optional(),
      })
      .parse(request.body);
    const item = await prisma.item.update({ where: { id: params.id }, data: body });
    reply.send({ item });
  });

  app.delete("/admin/items/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    await prisma.item.delete({ where: { id: params.id } });
    reply.send({ deleted: true });
  });

  app.get("/admin/events", async () => {
    const events = await prisma.event.findMany();
    return { events };
  });

  app.post("/admin/events", async (request) => {
    const body = z
      .object({
        name: z.string(),
        slug: z.string(),
        description: z.string().optional(),
        bannerUrl: z.string().optional(),
        eventType: z.string(),
        startsAt: z.coerce.date(),
        endsAt: z.coerce.date(),
        isActive: z.boolean().default(true),
      })
      .parse(request.body);
    const event = await prisma.event.create({ data: body });
    return { event };
  });

  app.patch("/admin/events/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        name: z.string().optional(),
        description: z.string().optional(),
        bannerUrl: z.string().optional(),
        eventType: z.string().optional(),
        startsAt: z.coerce.date().optional(),
        endsAt: z.coerce.date().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(request.body);
    const event = await prisma.event.update({ where: { id: params.id }, data: body });
    reply.send({ event });
  });

  app.delete("/admin/events/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    await prisma.event.delete({ where: { id: params.id } });
    reply.send({ deleted: true });
  });

  app.get("/admin/missions", async () => {
    const missions = await prisma.mission.findMany();
    return { missions };
  });

  app.post("/admin/missions", async (request) => {
    const body = z
      .object({
        title: z.string(),
        description: z.string().optional(),
        missionType: z.string(),
        goalValue: z.number().int(),
        xpReward: z.number().int(),
        coinReward: z.number().int(),
        isActive: z.boolean().default(true),
        startsAt: z.coerce.date(),
        endsAt: z.coerce.date(),
      })
      .parse(request.body);
    const mission = await prisma.mission.create({ data: body });
    return { mission };
  });

  app.patch("/admin/missions/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        title: z.string().optional(),
        description: z.string().optional(),
        missionType: z.string().optional(),
        goalValue: z.number().int().optional(),
        xpReward: z.number().int().optional(),
        coinReward: z.number().int().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(request.body);
    const mission = await prisma.mission.update({ where: { id: params.id }, data: body });
    reply.send({ mission });
  });

  app.delete("/admin/missions/:id", async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    await prisma.mission.delete({ where: { id: params.id } });
    reply.send({ deleted: true });
  });

  app.get("/admin/battle-pass", async () => {
    const seasons = await prisma.battlePassSeason.findMany({
      include: { rewards: true },
      orderBy: { startsAt: "desc" },
    });
    return { seasons };
  });

  app.get("/admin/reports", async () => {
    const today = new Date();
    const openingsToday = await prisma.opening.count({
      where: { openedAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
    });
    const newUsers = await prisma.user.count({
      where: { createdAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
    });
    return { openingsToday, newUsers };
  });

  app.get("/admin/moderation", async () => {
    const pendingTrades = await prisma.trade.count({ where: { status: "pending" } });
    const bannedUsers = await prisma.user.count({ where: { isBanned: true } });
    return { pendingTrades, bannedUsers };
  });
}
