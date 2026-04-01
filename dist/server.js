"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const helmet_1 = __importDefault(require("@fastify/helmet"));
const rate_limit_1 = __importDefault(require("@fastify/rate-limit"));
const cookie_1 = __importDefault(require("@fastify/cookie"));
const swagger_1 = __importDefault(require("@fastify/swagger"));
const swagger_ui_1 = __importDefault(require("@fastify/swagger-ui"));
const auth_1 = __importDefault(require("./plugins/auth"));
const env_1 = require("./config/env");
const modules_1 = require("./modules");
const fastify = (0, fastify_1.default)({
    logger: env_1.env.nodeEnv !== "production",
});
async function bootstrap() {
    await fastify.register(cors_1.default, { origin: true, credentials: true });
    await fastify.register(helmet_1.default, { global: true, crossOriginResourcePolicy: false });
    await fastify.register(rate_limit_1.default, { max: 200, timeWindow: "1 minute" });
    await fastify.register(cookie_1.default);
    await fastify.register(swagger_1.default, {
        swagger: {
            info: { title: env_1.env.appName, version: "1.0.0" },
            schemes: ["https"],
        },
    });
    await fastify.register(swagger_ui_1.default, { routePrefix: "/docs" });
    await fastify.register(auth_1.default);
    await (0, modules_1.registerRoutes)(fastify);
    try {
        await fastify.listen({ port: env_1.env.port, host: "0.0.0.0" });
        fastify.log.info(`🚀 ${env_1.env.appName} ouvindo na porta ${env_1.env.port}`);
    }
    catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
}
bootstrap();
//# sourceMappingURL=server.js.map