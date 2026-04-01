"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.env = {
    port: Number(process.env.PORT ?? 3333),
    jwtSecret: process.env.JWT_SECRET ?? "super-secret-change-me",
    appName: process.env.APP_NAME ?? "AG Drops API",
    nodeEnv: process.env.NODE_ENV ?? "development",
};
//# sourceMappingURL=env.js.map