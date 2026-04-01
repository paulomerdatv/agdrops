import { createHash, randomBytes } from "crypto";
import { Case, CaseItem, Item } from "@prisma/client";

export function generateServerSeed() {
  return randomBytes(32).toString("hex");
}

export function hashSeed(seed: string) {
  return createHash("sha256").update(seed).digest("hex");
}

type WeightedEntry = CaseItem & { item: Item };

export function pickByWeight(
  entries: WeightedEntry[],
  clientSeed: string,
  nonce: number
) {
  const total = entries.reduce((sum, e) => sum + e.dropWeight, 0);
  const digest = createHash("sha256")
    .update(`${clientSeed}:${nonce}:${total}`)
    .digest("hex");
  const roll = parseInt(digest.slice(0, 8), 16) / 0xffffffff;

  let cumulative = 0;
  for (const entry of entries) {
    cumulative += entry.dropWeight / total;
    if (roll <= cumulative) return entry;
  }
  return entries[entries.length - 1];
}

export function applyHyperDrop(caseData: Case) {
  const triggered = Math.random() < caseData.hyperDropChance;
  const multiplier = triggered ? 1.3 : 1;
  return { triggered, multiplier };
}
