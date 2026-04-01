import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { z } from "zod";

export default async function usersModule(app: FastifyInstance) {
  app.get("/users/me", { preHandler: [app.authenticate] }, async (request) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user!.id },
      include: { profile: true },
    });
    return { user: user ? sanitize(user) : null };
  });

  app.patch(
    "/users/me",
    { preHandler: [app.authenticate] },
    async (request) => {
      const bodySchema = z.object({
        avatarUrl: z.string().url().optional(),
        username: z.string().min(3).optional(),
      });
      const data = bodySchema.parse(request.body);
      const user = await prisma.user.update({
        where: { id: request.user!.id },
        data,
        include: { profile: true },
      });
      return { user: sanitize(user) };
    }
  );

  app.get("/profiles/:username", async (request, reply) => {
    const params = z.object({ username: z.string() }).parse(request.params);
    const user = await prisma.user.findUnique({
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
    if (!user) return reply.code(404).send({ error: "Perfil não encontrado" });
    return { user: sanitize(user) };
  });

  app.patch(
    "/profiles/me/customize",
    { preHandler: [app.authenticate] },
    async (request) => {
      const bodySchema = z.object({
        bio: z.string().max(280).optional(),
        theme: z.string().optional(),
        bannerUrl: z.string().url().optional(),
        favoriteTeam: z.string().optional(),
        favoriteWeapon: z.string().optional(),
        country: z.string().optional(),
        socialLink: z.string().url().optional(),
        showInventory: z.boolean().optional(),
        showStats: z.boolean().optional(),
      });
      const data = bodySchema.parse(request.body);
      const profile = await prisma.profile.update({
        where: { userId: request.user!.id },
        data,
      });
      return { profile };
    }
  );

  app.get(
    "/users/me/stats",
    { preHandler: [app.authenticate] },
    async (request) => {
      const userId = request.user!.id;
      const [openings, inventoryCount] = await Promise.all([
        prisma.opening.count({ where: { userId } }),
        prisma.inventory.count({ where: { userId, status: "active" } }),
      ]);
      return { openings, inventoryCount };
    }
  );
}

function sanitize(user: any) {
  const { passwordHash, ...rest } = user;
  return rest;
}
