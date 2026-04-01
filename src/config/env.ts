import dotenv from "dotenv";
dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 3333),
  jwtSecret: process.env.JWT_SECRET ?? "super-secret-change-me",
  appName: process.env.APP_NAME ?? "AG Drops API",
  nodeEnv: process.env.NODE_ENV ?? "development",
};
