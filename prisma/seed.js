"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    const passwordHash = await bcryptjs_1.default.hash("Admin@123", 10);
    const admin = await prisma.user.upsert({
        where: { email: "admin@agdrops.com" },
        update: {},
        create: {
            email: "admin@agdrops.com",
            username: "ag_admin",
            passwordHash,
            role: "admin",
            coins: 50000,
            isVerified: true,
            profile: { create: { bio: "Admin AG Drops" } },
        },
    });
    const itemsData = [
        {
            name: "AK-47 | Redline",
            weaponType: "Rifle",
            skinName: "Redline",
            rarity: "Classified",
            collection: "Phoenix",
            baseValue: 18.5,
            imageUrl: "https://images.steampowered.com/apps/730/icons/econ/default_generated/ak47_redline_light_large.12345.png",
        },
        {
            name: "M4A1-S | Hot Rod",
            weaponType: "Rifle",
            skinName: "Hot Rod",
            rarity: "Covert",
            collection: "Chop Shop",
            baseValue: 220,
            imageUrl: "https://images.steampowered.com/apps/730/icons/econ/default_generated/m4a1_silencer_hot_rod_light_large.12345.png",
        },
        {
            name: "AWP | Asiimov",
            weaponType: "Sniper",
            skinName: "Asiimov",
            rarity: "Covert",
            collection: "Phoenix",
            baseValue: 75,
            imageUrl: "https://images.steampowered.com/apps/730/icons/econ/default_generated/awp_asiimov_light_large.12345.png",
        },
        {
            name: "USP-S | Kill Confirmed",
            weaponType: "Pistol",
            skinName: "Kill Confirmed",
            rarity: "Covert",
            collection: "Revolver",
            baseValue: 60,
            imageUrl: "https://images.steampowered.com/apps/730/icons/econ/default_generated/usp_kill_confirmed_light_large.12345.png",
        },
        {
            name: "Desert Eagle | Blaze",
            weaponType: "Pistol",
            skinName: "Blaze",
            rarity: "Classified",
            collection: "Dust",
            baseValue: 180,
            imageUrl: "https://images.steampowered.com/apps/730/icons/econ/default_generated/deagle_blaze_light_large.12345.png",
        },
        {
            name: "AK-47 | Slate",
            weaponType: "Rifle",
            skinName: "Slate",
            rarity: "Restricted",
            collection: "Snakebite",
            baseValue: 9,
            imageUrl: "https://images.steampowered.com/apps/730/icons/econ/default_generated/ak47_slate_light_large.12345.png",
        },
    ];
    const items = [];
    for (const data of itemsData) {
        const existing = await prisma.item.findFirst({ where: { name: data.name } });
        if (existing) {
            items.push(existing);
        }
        else {
            items.push(await prisma.item.create({ data }));
        }
    }
    const premiumCase = await prisma.case.upsert({
        where: { slug: "elite-fire" },
        update: {},
        create: {
            name: "Elite Fire",
            slug: "elite-fire",
            description: "Seleção de rifles agressivos e premium.",
            imageUrl: "https://images.unsplash.com/photo-1526413232647-04c502590280?auto=format&fit=crop&w=800&q=80",
            bannerUrl: "https://images.unsplash.com/photo-1507608869274-d3177c8bb4c7?auto=format&fit=crop&w=1600&q=80",
            priceVirtual: 900,
            rarityTheme: "Vermelho",
            hyperDropChance: 0.08,
            isFeatured: true,
        },
    });
    const starterCase = await prisma.case.upsert({
        where: { slug: "neon-rush" },
        update: {},
        create: {
            name: "Neon Rush",
            slug: "neon-rush",
            description: "Caixa de entrada com skins populares.",
            imageUrl: "https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=800&q=80",
            bannerUrl: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1600&q=80",
            priceVirtual: 220,
            rarityTheme: "Neon",
            hyperDropChance: 0.05,
            isFeatured: true,
        },
    });
    const cases = [
        {
            case: premiumCase,
            items: [
                { name: "AK-47 | Redline", weight: 45 },
                { name: "M4A1-S | Hot Rod", weight: 6 },
                { name: "AWP | Asiimov", weight: 14 },
                { name: "USP-S | Kill Confirmed", weight: 12 },
                { name: "Desert Eagle | Blaze", weight: 8 },
                { name: "AK-47 | Slate", weight: 65 },
            ],
        },
        {
            case: starterCase,
            items: [
                { name: "AK-47 | Redline", weight: 22 },
                { name: "AWP | Asiimov", weight: 5 },
                { name: "AK-47 | Slate", weight: 80 },
                { name: "Desert Eagle | Blaze", weight: 3 },
            ],
        },
    ];
    for (const c of cases) {
        for (const [index, entry] of c.items.entries()) {
            const item = items.find((i) => i.name === entry.name);
            await prisma.caseItem.upsert({
                where: { caseId_itemId: { caseId: c.case.id, itemId: item.id } },
                update: { dropWeight: entry.weight, displayOrder: index },
                create: {
                    caseId: c.case.id,
                    itemId: item.id,
                    dropWeight: entry.weight,
                    displayOrder: index,
                },
            });
        }
    }
    await prisma.event.upsert({
        where: { slug: "operacao-neon" },
        update: {},
        create: {
            name: "Operação Neon",
            slug: "operacao-neon",
            description: "Evento com bônus de XP e Hyper Drop turbinado.",
            eventType: "seasonal",
            bannerUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80",
            startsAt: new Date(),
            endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
            isActive: true,
        },
    });
    await prisma.mission.upsert({
        where: { id: "mission-open-10" },
        update: {},
        create: {
            id: "mission-open-10",
            title: "Abra 10 caixas",
            description: "Complete 10 aberturas em qualquer caixa.",
            missionType: "open_cases",
            goalValue: 10,
            xpReward: 150,
            coinReward: 500,
            startsAt: new Date(),
            endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
            isActive: true,
        },
    });
    const season = await prisma.battlePassSeason.upsert({
        where: { slug: "pre-season-1" },
        update: {},
        create: {
            name: "Pre-Season 1",
            slug: "pre-season-1",
            startsAt: new Date(),
            endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
            isActive: true,
        },
    });
    const rewardsData = [
        { seasonId: season.id, tier: 1, rewardType: "coins", rewardValue: "250", isPremium: false },
        { seasonId: season.id, tier: 5, rewardType: "case", rewardValue: starterCase.id, isPremium: false },
        { seasonId: season.id, tier: 10, rewardType: "badge", rewardValue: "Neon Hunter", isPremium: true },
    ];
    for (const reward of rewardsData) {
        const exists = await prisma.battlePassReward.findFirst({
            where: { seasonId: reward.seasonId, tier: reward.tier },
        });
        if (!exists)
            await prisma.battlePassReward.create({ data: reward });
    }
    console.log("Seed concluído. Admin: admin@agdrops.com / Admin@123");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map