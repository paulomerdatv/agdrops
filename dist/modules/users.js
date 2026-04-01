"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = usersModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function usersModule(app) {
    app.get("/users/me", { preHandler: [app.authenticate] }, async (request) => {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: request.user.id },
            include: { profile: true },
        });
        return { user: user ? sanitize(user) : null };
    });
    app.patch("/users/me", { preHandler: [app.authenticate] }, async (request) => {
        const bodySchema = zod_1.z.object({
            avatarUrl: zod_1.z.string().url().optional(),
            username: zod_1.z.string().min(3).optional(),
        });
        const data = bodySchema.parse(request.body);
        const user = await prisma_1.prisma.user.update({
            where: { id: request.user.id },
            data,
            include: { profile: true },
        });
        return { user: sanitize(user) };
    });
    app.get("/profiles/:username", async (request, reply) => {
        const params = zod_1.z.object({ username: zod_1.z.string() }).parse(request.params);
        const user = await prisma_1.prisma.user.findUnique({
            where: { username: params.username },
            include: {
                profile: true,
                inventory: {
                    where: { status: "active" },
                    include: { item: true, case: true },
                    take: 20,
                },
                openings: { orderBy: { openedAt: "desc" }, take: 10, include: { case: true, resultItem: true } },
            },
        });
        if (!user)
            return reply.code(404).send({ error: "Perfil não encontrado" });
        return { user: sanitize(user) };
    });
    app.patch("/profiles/me/customize", { preHandler: [app.authenticate] }, async (request) => {
        const bodySchema = zod_1.z.object({
            bio: zod_1.z.string().max(280).optional(),
            theme: zod_1.z.string().optional(),
            bannerUrl: zod_1.z.string().url().optional(),
            favoriteTeam: zod_1.z.string().optional(),
            favoriteWeapon: zod_1.z.string().optional(),
            country: zod_1.z.string().optional(),
            socialLink: zod_1.z.string().url().optional(),
            showInventory: zod_1.z.boolean().optional(),
            showStats: zod_1.z.boolean().optional(),
        });
        const data = bodySchema.parse(request.body);
        const profile = await prisma_1.prisma.profile.update({
            where: { userId: request.user.id },
            data,
        });
        return { profile };
    });
    app.get("/users/me/stats", { preHandler: [app.authenticate] }, async (request) => {
        const userId = request.user.id;
        const [openings, inventoryCount] = await Promise.all([
            prisma_1.prisma.opening.count({ where: { userId } }),
            prisma_1.prisma.inventory.count({ where: { userId, status: "active" } }),
        ]);
        return { openings, inventoryCount };
    });
}
function sanitize(user) {
    const { passwordHash, ...rest } = user;
    return rest;
}
//# sourceMappingURL=users.js.map