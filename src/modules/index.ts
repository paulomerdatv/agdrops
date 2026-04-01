import { FastifyInstance } from "fastify";
import authModule from "./auth";
import usersModule from "./users";
import casesModule from "./cases";
import itemsModule from "./items";
import openingsModule from "./openings";
import inventoryModule from "./inventory";
import fairnessModule from "./fairness";
import leaderboardModule from "./leaderboard";
import eventsModule from "./events";
import missionsModule from "./missions";
import notificationsModule from "./notifications";
import socialModule from "./social";
import tradeModule from "./trade";
import upgradeModule from "./upgrade";
import adminModule from "./admin";
import battlePassModule from "./battlepass";
import rewardsModule from "./rewards";

export async function registerRoutes(app: FastifyInstance) {
  await authModule(app);
  await usersModule(app);
  await casesModule(app);
  await itemsModule(app);
  await openingsModule(app);
  await inventoryModule(app);
  await fairnessModule(app);
  await leaderboardModule(app);
  await eventsModule(app);
  await missionsModule(app);
  await battlePassModule(app);
  await rewardsModule(app);
  await notificationsModule(app);
  await socialModule(app);
  await tradeModule(app);
  await upgradeModule(app);
  await adminModule(app);
}
