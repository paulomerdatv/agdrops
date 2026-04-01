"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = rewardsModule;
const prisma_1 = require("../lib/prisma");
async function rewardsModule(app) {
    app.post("/daily-reward", { preHandler: [app.authenticate] }, async (request, reply) => {
        const user = await prisma_1.prisma.user.findUnique({ where: { id: request.user.id } });
        if (!user)
            return reply.code(404).send({ error: "Usuário não encontrado" });
        const today = new Date();
        const alreadyClaimed = user.lastDailyRewardAt &&
            new Date(user.lastDailyRewardAt).toDateString() === today.toDateString();
        if (alreadyClaimed)
            return reply.code(400).send({ error: "Recompensa diária já coletada" });
        const rewardCoins = 200;
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { coins: { increment: rewardCoins }, lastDailyRewardAt: today },
        });
        reply.send({ claimed: true, coins: rewardCoins });
    });
}
//# sourceMappingURL=rewards.js.map