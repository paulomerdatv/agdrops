"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = notificationsModule;
const prisma_1 = require("../lib/prisma");
const zod_1 = require("zod");
async function notificationsModule(app) {
    app.get("/notifications", { preHandler: [app.authenticate] }, async (request) => {
        const notifications = await prisma_1.prisma.notification.findMany({
            where: { userId: request.user.id },
            orderBy: { createdAt: "desc" },
            take: 50,
        });
        return { notifications };
    });
    app.post("/notifications/read-all", { preHandler: [app.authenticate] }, async (request) => {
        await prisma_1.prisma.notification.updateMany({
            where: { userId: request.user.id },
            data: { isRead: true },
        });
        return { read: true };
    });
    app.post("/notifications/:id/read", { preHandler: [app.authenticate] }, async (request, reply) => {
        const { id } = zod_1.z.object({ id: zod_1.z.string() }).parse(request.params);
        const updated = await prisma_1.prisma.notification.updateMany({
            where: { id, userId: request.user.id },
            data: { isRead: true },
        });
        if (!updated.count)
            return reply.code(404).send({ error: "Notificação não encontrada" });
        return { read: true };
    });
}
//# sourceMappingURL=notifications.js.map