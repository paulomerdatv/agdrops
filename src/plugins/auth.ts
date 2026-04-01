import fp from "fastify-plugin";
import { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../config/env";

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export default fp(async (fastify) => {
  fastify.register(import("@fastify/jwt"), {
    secret: env.jwtSecret,
    sign: { expiresIn: "30m" },
  });

  fastify.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
        const payload = request.user as any;
        request.user = { id: payload.id, role: payload.role };
      } catch (err) {
        reply.code(401).send({ error: "Unauthorized" });
      }
    }
  );
});
