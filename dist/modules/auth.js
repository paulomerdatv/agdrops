"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = authModule;
const prisma_1 = require("../lib/prisma");
const crypto_1 = require("../utils/crypto");
const zod_1 = require("zod");
const crypto_2 = require("crypto");
const resetTokens = new Map();
async function authModule(app) {
    app.post("/auth/register", async (request, reply) => {
        const bodySchema = zod_1.z.object({
            email: zod_1.z.string().email(),
            username: zod_1.z.string().min(3),
            password: zod_1.z.string().min(8),
        });
        const body = bodySchema.parse(request.body);
        const existing = await prisma_1.prisma.user.findFirst({
            where: { OR: [{ email: body.email }, { username: body.username }] },
        });
        if (existing) {
            return reply.code(409).send({ error: "Email ou usuário já existe." });
        }
        const passwordHash = await (0, crypto_1.hashPassword)(body.password);
        const user = await prisma_1.prisma.user.create({
            data: {
                email: body.email,
                username: body.username,
                passwordHash,
                profile: { create: {} },
            },
            include: { profile: true },
        });
        const token = app.jwt.sign({ id: user.id, role: user.role });
        const refreshToken = app.jwt.sign({ id: user.id, role: user.role, type: "refresh" }, { expiresIn: "7d" });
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
        const bodySchema = zod_1.z.object({
            email: zod_1.z.string().email().or(zod_1.z.string().min(3)),
            password: zod_1.z.string().min(8),
        });
        const body = bodySchema.parse(request.body);
        const user = await prisma_1.prisma.user.findFirst({
            where: {
                OR: [{ email: body.email }, { username: body.email }],
            },
        });
        if (!user)
            return reply.code(401).send({ error: "Credenciais inválidas" });
        const ok = await (0, crypto_1.verifyPassword)(body.password, user.passwordHash);
        if (!ok)
            return reply.code(401).send({ error: "Credenciais inválidas" });
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });
        const token = app.jwt.sign({ id: user.id, role: user.role });
        const refreshToken = app.jwt.sign({ id: user.id, role: user.role, type: "refresh" }, { expiresIn: "7d" });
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
        if (!refreshToken)
            return reply.code(401).send({ error: "Sem refresh" });
        try {
            const payload = app.jwt.verify(refreshToken);
            if (payload.type !== "refresh")
                throw new Error("invalid");
            const token = app.jwt.sign({ id: payload.id, role: payload.role });
            reply.send({ token });
        }
        catch (err) {
            reply.code(401).send({ error: "Refresh inválido" });
        }
    });
    app.get("/auth/me", { preHandler: [app.authenticate] }, async (request) => {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: request.user.id },
            include: { profile: true },
        });
        return { user: user ? sanitizeUser(user) : null };
    });
    app.post("/auth/verify-email", { preHandler: [app.authenticate] }, async (request, reply) => {
        await prisma_1.prisma.user.update({
            where: { id: request.user.id },
            data: { isVerified: true },
        });
        reply.send({ verified: true });
    });
    app.post("/auth/forgot-password", async (request, reply) => {
        const bodySchema = zod_1.z.object({ email: zod_1.z.string().email() });
        const { email } = bodySchema.parse(request.body);
        const user = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (!user)
            return reply.send({ ok: true });
        const token = (0, crypto_2.randomBytes)(24).toString("hex");
        resetTokens.set(token, {
            userId: user.id,
            expiresAt: Date.now() + 1000 * 60 * 30,
        });
        // Em produção, envie e-mail. Aqui retornamos para facilitar QA.
        reply.send({ resetToken: token, expiresInMinutes: 30 });
    });
    app.post("/auth/reset-password", async (request, reply) => {
        const bodySchema = zod_1.z.object({
            token: zod_1.z.string().min(10),
            password: zod_1.z.string().min(8),
        });
        const { token, password } = bodySchema.parse(request.body);
        const stored = resetTokens.get(token);
        if (!stored || stored.expiresAt < Date.now()) {
            return reply.code(400).send({ error: "Token inválido ou expirado" });
        }
        const passwordHash = await (0, crypto_1.hashPassword)(password);
        await prisma_1.prisma.user.update({
            where: { id: stored.userId },
            data: { passwordHash },
        });
        resetTokens.delete(token);
        reply.send({ ok: true });
    });
}
function sanitizeUser(user) {
    const { passwordHash, ...rest } = user;
    return rest;
}
//# sourceMappingURL=auth.js.map