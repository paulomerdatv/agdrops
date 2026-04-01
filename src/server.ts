import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import cookie from "@fastify/cookie";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import authPlugin from "./plugins/auth";
import { env } from "./config/env";
import { registerRoutes } from "./modules";

const fastify = Fastify({
  logger: env.nodeEnv !== "production",
});

async function bootstrap() {
  await fastify.register(cors, { origin: true, credentials: true });
  await fastify.register(helmet, { global: true, crossOriginResourcePolicy: false });
  await fastify.register(rateLimit, { max: 200, timeWindow: "1 minute" });
  await fastify.register(cookie);
  await fastify.register(swagger, {
    swagger: {
      info: { title: env.appName, version: "1.0.0" },
      schemes: ["https"],
    },
  });
  await fastify.register(swaggerUI, { routePrefix: "/docs" });
  await fastify.register(authPlugin);

  await registerRoutes(fastify);

  try {
    await fastify.listen({ port: env.port, host: "0.0.0.0" });
    fastify.log.info(`🚀 ${env.appName} ouvindo na porta ${env.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

bootstrap();
