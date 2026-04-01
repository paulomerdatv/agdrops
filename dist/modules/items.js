"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = itemsModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function itemsModule(app) {
    app.get("/items", async (request) => {
        const query = zod_1.z
            .object({
            rarity: zod_1.z.string().optional(),
            collection: zod_1.z.string().optional(),
            search: zod_1.z.string().optional(),
            limit: zod_1.z.coerce.number().min(1).max(100).default(50),
        })
            .parse(request.query);
        const items = await prisma_1.prisma.item.findMany({
            where: {
                rarity: query.rarity,
                collection: query.collection,
                name: query.search
                    ? { contains: query.search, mode: "insensitive" }
                    : undefined,
            },
            take: query.limit,
            orderBy: { rarity: "desc" },
        });
        return { items };
    });
    app.get("/items/:id", async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const item = await prisma_1.prisma.item.findUnique({ where: { id } });
        if (!item)
            return reply.code(404).send({ error: "Item não encontrado" });
        return { item };
    });
    app.get("/items/rarities", async () => {
        const rarities = await prisma_1.prisma.item.groupBy({ by: ["rarity"], _count: true });
        return { rarities };
    });
    app.get("/items/collections", async () => {
        const collections = await prisma_1.prisma.item.groupBy({
            by: ["collection"],
            _count: true,
        });
        return { collections };
    });
}
//# sourceMappingURL=items.js.map