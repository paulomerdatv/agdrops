"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateServerSeed = generateServerSeed;
exports.hashSeed = hashSeed;
exports.pickByWeight = pickByWeight;
exports.applyHyperDrop = applyHyperDrop;
const crypto_1 = require("crypto");
function generateServerSeed() {
    return (0, crypto_1.randomBytes)(32).toString("hex");
}
function hashSeed(seed) {
    return (0, crypto_1.createHash)("sha256").update(seed).digest("hex");
}
function pickByWeight(entries, clientSeed, nonce) {
    const total = entries.reduce((sum, e) => sum + e.dropWeight, 0);
    const digest = (0, crypto_1.createHash)("sha256")
        .update(`${clientSeed}:${nonce}:${total}`)
        .digest("hex");
    const roll = parseInt(digest.slice(0, 8), 16) / 0xffffffff;
    let cumulative = 0;
    for (const entry of entries) {
        cumulative += entry.dropWeight / total;
        if (roll <= cumulative)
            return entry;
    }
    return entries[entries.length - 1];
}
function applyHyperDrop(caseData) {
    const triggered = Math.random() < caseData.hyperDropChance;
    const multiplier = triggered ? 1.3 : 1;
    return { triggered, multiplier };
}
//# sourceMappingURL=fairness.js.map