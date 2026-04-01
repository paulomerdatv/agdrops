import "@fastify/jwt";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { id: string; role: string; type?: string };
    user: { id: string; role: string; type?: string };
  }
}
