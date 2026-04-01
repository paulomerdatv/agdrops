"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = adminModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function adminModule(app) {
    app.addHook("preHandler", async (request, reply) => {
        if (request.url.startsWith("/admin")) {
            await app.authenticate(request, reply);
            const role = request.user?.role;
            if (role !== "admin") {
                return reply.code(403).send({ error: "Acesso restrito" });
            }
        }
    });
    app.get("/admin/stats", async () => {
        const [users, cases, items, openings] = await Promise.all([
            prisma_1.prisma.user.count(),
            prisma_1.prisma.case.count(),
            prisma_1.prisma.item.count(),
            prisma_1.prisma.opening.count(),
        ]);
        return { users, cases, items, openings };
    });
    app.get("/admin/users", async () => {
        const users = await prisma_1.prisma.user.findMany({
            orderBy: { createdAt: "desc" },
            select: { id: true, email: true, username: true, role: true, isBanned: true },
        });
        return { users };
    });
    app.patch("/admin/users/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const body = zod_1.z
            .object({ role: zod_1.z.string().optional(), isBanned: zod_1.z.boolean().optional() })
            .parse(request.body);
        const user = await prisma_1.prisma.user.update({
            where: { id: params.id },
            data: body,
            select: { id: true, username: true, role: true, isBanned: true },
        });
        reply.send({ user });
    });
    app.get("/admin/cases", async () => {
        const cases = await prisma_1.prisma.case.findMany({ include: { caseItems: true } });
        return { cases };
    });
    app.post("/admin/cases", async (request) => {
        const body = zod_1.z
            .object({
            name: zod_1.z.string(),
            slug: zod_1.z.string(),
            description: zod_1.z.string().optional(),
            imageUrl: zod_1.z.string().optional(),
            bannerUrl: zod_1.z.string().optional(),
            priceVirtual: zod_1.z.number().int(),
            rarityTheme: zod_1.z.string().optional(),
            isActive: zod_1.z.boolean().default(true),
            isFeatured: zod_1.z.boolean().default(false),
            hyperDropChance: zod_1.z.number().min(0).max(1).default(0.02),
        })
            .parse(request.body);
        const created = await prisma_1.prisma.case.create({ data: body });
        return { case: created };
    });
    app.patch("/admin/cases/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const body = zod_1.z
            .object({
            name: zod_1.z.string().optional(),
            description: zod_1.z.string().optional(),
            imageUrl: zod_1.z.string().optional(),
            bannerUrl: zod_1.z.string().optional(),
            priceVirtual: zod_1.z.number().int().optional(),
            rarityTheme: zod_1.z.string().optional(),
            isActive: zod_1.z.boolean().optional(),
            isFeatured: zod_1.z.boolean().optional(),
            hyperDropChance: zod_1.z.number().min(0).max(1).optional(),
        })
            .parse(request.body);
        const updated = await prisma_1.prisma.case.update({ where: { id: params.id }, data: body });
        reply.send({ case: updated });
    });
    app.delete("/admin/cases/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        await prisma_1.prisma.case.delete({ where: { id: params.id } });
        reply.send({ deleted: true });
    });
    app.get("/admin/items", async () => {
        const items = await prisma_1.prisma.item.findMany({ orderBy: { createdAt: "desc" } });
        return { items };
    });
    app.post("/admin/items", async (request) => {
        const body = zod_1.z
            .object({
            name: zod_1.z.string(),
            weaponType: zod_1.z.string().optional(),
            skinName: zod_1.z.string().optional(),
            rarity: zod_1.z.string(),
            collection: zod_1.z.string().optional(),
            imageUrl: zod_1.z.string().optional(),
            baseValue: zod_1.z.number().optional(),
            isSpecial: zod_1.z.boolean().optional(),
        })
            .parse(request.body);
        const item = await prisma_1.prisma.item.create({ data: body });
        return { item };
    });
    app.patch("/admin/items/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const body = zod_1.z
            .object({
            name: zod_1.z.string().optional(),
            rarity: zod_1.z.string().optional(),
            collection: zod_1.z.string().optional(),
            imageUrl: zod_1.z.string().optional(),
            baseValue: zod_1.z.number().optional(),
            isSpecial: zod_1.z.boolean().optional(),
        })
            .parse(request.body);
        const item = await prisma_1.prisma.item.update({ where: { id: params.id }, data: body });
        reply.send({ item });
    });
    app.delete("/admin/items/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        await prisma_1.prisma.item.delete({ where: { id: params.id } });
        reply.send({ deleted: true });
    });
    app.get("/admin/events", async () => {
        const events = await prisma_1.prisma.event.findMany();
        return { events };
    });
    app.post("/admin/events", async (request) => {
        const body = zod_1.z
            .object({
            name: zod_1.z.string(),
            slug: zod_1.z.string(),
            description: zod_1.z.string().optional(),
            bannerUrl: zod_1.z.string().optional(),
            eventType: zod_1.z.string(),
            startsAt: zod_1.z.coerce.date(),
            endsAt: zod_1.z.coerce.date(),
            isActive: zod_1.z.boolean().default(true),
        })
            .parse(request.body);
        const event = await prisma_1.prisma.event.create({ data: body });
        return { event };
    });
    app.patch("/admin/events/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const body = zod_1.z
            .object({
            name: zod_1.z.string().optional(),
            description: zod_1.z.string().optional(),
            bannerUrl: zod_1.z.string().optional(),
            eventType: zod_1.z.string().optional(),
            startsAt: zod_1.z.coerce.date().optional(),
            endsAt: zod_1.z.coerce.date().optional(),
            isActive: zod_1.z.boolean().optional(),
        })
            .parse(request.body);
        const event = await prisma_1.prisma.event.update({ where: { id: params.id }, data: body });
        reply.send({ event });
    });
    app.delete("/admin/events/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        await prisma_1.prisma.event.delete({ where: { id: params.id } });
        reply.send({ deleted: true });
    });
    app.get("/admin/missions", async () => {
        const missions = await prisma_1.prisma.mission.findMany();
        return { missions };
    });
    app.post("/admin/missions", async (request) => {
        const body = zod_1.z
            .object({
            title: zod_1.z.string(),
            description: zod_1.z.string().optional(),
            missionType: zod_1.z.string(),
            goalValue: zod_1.z.number().int(),
            xpReward: zod_1.z.number().int(),
            coinReward: zod_1.z.number().int(),
            isActive: zod_1.z.boolean().default(true),
            startsAt: zod_1.z.coerce.date(),
            endsAt: zod_1.z.coerce.date(),
        })
            .parse(request.body);
        const mission = await prisma_1.prisma.mission.create({ data: body });
        return { mission };
    });
    app.patch("/admin/missions/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const body = zod_1.z
            .object({
            title: zod_1.z.string().optional(),
            description: zod_1.z.string().optional(),
            missionType: zod_1.z.string().optional(),
            goalValue: zod_1.z.number().int().optional(),
            xpReward: zod_1.z.number().int().optional(),
            coinReward: zod_1.z.number().int().optional(),
            isActive: zod_1.z.boolean().optional(),
        })
            .parse(request.body);
        const mission = await prisma_1.prisma.mission.update({ where: { id: params.id }, data: body });
        reply.send({ mission });
    });
    app.delete("/admin/missions/:id", async (request, reply) => {
        const params = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        await prisma_1.prisma.mission.delete({ where: { id: params.id } });
        reply.send({ deleted: true });
    });
    app.get("/admin/battle-pass", async () => {
        const seasons = await prisma_1.prisma.battlePassSeason.findMany({
            include: { rewards: true },
            orderBy: { startsAt: "desc" },
        });
        return { seasons };
    });
    app.get("/admin/reports", async () => {
        const today = new Date();
        const openingsToday = await prisma_1.prisma.opening.count({
            where: { openedAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
        });
        const newUsers = await prisma_1.prisma.user.count({
            where: { createdAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
        });
        return { openingsToday, newUsers };
    });
    app.get("/admin/moderation", async () => {
        const pendingTrades = await prisma_1.prisma.trade.count({ where: { status: "pending" } });
        const bannedUsers = await prisma_1.prisma.user.count({ where: { isBanned: true } });
        return { pendingTrades, bannedUsers };
    });
}
//# sourceMappingURL=admin.js.map