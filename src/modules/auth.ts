import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";
import { hashPassword, verifyPassword } from "../utils/crypto";
import { z } from "zod";
import { randomBytes } from "crypto";

const resetTokens = new Map<string, { userId: string; expiresAt: number }>();

export default async function authModule(app: FastifyInstance) {
  app.post("/auth/register", async (request, reply) => {
    const bodySchema = z.object({
      email: z.string().email(),
      username: z.string().min(3),
      password: z.string().min(8),
    });
    const body = bodySchema.parse(request.body);

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: body.email }, { username: body.username }] },
    });
    if (existing) {
      return reply.code(409).send({ error: "Email ou usuário já existe." });
    }

    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        email: body.email,
        username: body.username,
        passwordHash,
        profile: { create: {} },
      },
      include: { profile: true },
    });

    const token = app.jwt.sign({ id: user.id, role: user.role });
    const refreshToken = app.jwt.sign(
      { id: user.id, role: user.role, type: "refresh" },
      { expiresIn: "7d" }
    );
    reply
      .setCookie("refreshToken", refreshToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      })
      .send({ token, user: sanitizeUser(user) });
  });

  app.post("/auth/login", async (request, reply) => {
    const bodySchema = z.object({
      email: z.string().email().or(z.string().min(3)),
      password: z.string().min(8),
    });
    const body = bodySchema.parse(request.body);

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: body.email }, { username: body.email }],
      },
    });
    if (!user) return reply.code(401).send({ error: "Credenciais inválidas" });

    const ok = await verifyPassword(body.password, user.passwordHash);
    if (!ok) return reply.code(401).send({ error: "Credenciais inválidas" });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = app.jwt.sign({ id: user.id, role: user.role });
    const refreshToken = app.jwt.sign(
      { id: user.id, role: user.role, type: "refresh" },
      { expiresIn: "7d" }
    );
    reply
      .setCookie("refreshToken", refreshToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      })
      .send({ token, user: sanitizeUser(user) });
  });

  app.post("/auth/logout", async (_request, reply) => {
    reply.clearCookie("refreshToken").send({ ok: true });
  });

  app.post("/auth/refresh", async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) return reply.code(401).send({ error: "Sem refresh" });
    try {
      const payload = app.jwt.verify(refreshToken) as any;
      if (payload.type !== "refresh") throw new Error("invalid");
      const token = app.jwt.sign({ id: payload.id, role: payload.role });
      reply.send({ token });
    } catch (err) {
      reply.code(401).send({ error: "Refresh inválido" });
    }
  });

  app.get("/auth/me", { preHandler: [app.authenticate] }, async (request) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user!.id },
      include: { profile: true },
    });
    return { user: user ? sanitizeUser(user) : null };
  });

  app.post(
    "/auth/verify-email",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      await prisma.user.update({
        where: { id: request.user!.id },
        data: { isVerified: true },
      });
      reply.send({ verified: true });
    }
  );

  app.post("/auth/forgot-password", async (request, reply) => {
    const bodySchema = z.object({ email: z.string().email() });
    const { email } = bodySchema.parse(request.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return reply.send({ ok: true });
    const token = randomBytes(24).toString("hex");
    resetTokens.set(token, {
      userId: user.id,
      expiresAt: Date.now() + 1000 * 60 * 30,
    });
    // Em produção, envie e-mail. Aqui retornamos para facilitar QA.
    reply.send({ resetToken: token, expiresInMinutes: 30 });
  });

  app.post("/auth/reset-password", async (request, reply) => {
    const bodySchema = z.object({
      token: z.string().min(10),
      password: z.string().min(8),
    });
    const { token, password } = bodySchema.parse(request.body);
    const stored = resetTokens.get(token);
    if (!stored || stored.expiresAt < Date.now()) {
      return reply.code(400).send({ error: "Token inválido ou expirado" });
    }
    const passwordHash = await hashPassword(password);
    await prisma.user.update({
      where: { id: stored.userId },
      data: { passwordHash },
    });
    resetTokens.delete(token);
    reply.send({ ok: true });
  });
}

function sanitizeUser(user: any) {
  const { passwordHash, ...rest } = user;
  return rest;
}
