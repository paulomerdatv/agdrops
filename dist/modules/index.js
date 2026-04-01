"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerRoutes = registerRoutes;
const auth_1 = __importDefault(require("./auth"));
const users_1 = __importDefault(require("./users"));
const cases_1 = __importDefault(require("./cases"));
const items_1 = __importDefault(require("./items"));
const openings_1 = __importDefault(require("./openings"));
const inventory_1 = __importDefault(require("./inventory"));
const fairness_1 = __importDefault(require("./fairness"));
const leaderboard_1 = __importDefault(require("./leaderboard"));
const events_1 = __importDefault(require("./events"));
const missions_1 = __importDefault(require("./missions"));
const notifications_1 = __importDefault(require("./notifications"));
const social_1 = __importDefault(require("./social"));
const trade_1 = __importDefault(require("./trade"));
const upgrade_1 = __importDefault(require("./upgrade"));
const admin_1 = __importDefault(require("./admin"));
const battlepass_1 = __importDefault(require("./battlepass"));
const rewards_1 = __importDefault(require("./rewards"));
async function registerRoutes(app) {
    await (0, auth_1.default)(app);
    await (0, users_1.default)(app);
    await (0, cases_1.default)(app);
    await (0, items_1.default)(app);
    await (0, openings_1.default)(app);
    await (0, inventory_1.default)(app);
    await (0, fairness_1.default)(app);
    await (0, leaderboard_1.default)(app);
    await (0, events_1.default)(app);
    await (0, missions_1.default)(app);
    await (0, battlepass_1.default)(app);
    await (0, rewards_1.default)(app);
    await (0, notifications_1.default)(app);
    await (0, social_1.default)(app);
    await (0, trade_1.default)(app);
    await (0, upgrade_1.default)(app);
    await (0, admin_1.default)(app);
}
//# sourceMappingURL=index.js.map