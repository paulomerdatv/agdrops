import { Case, CaseItem, Item } from "@prisma/client";
export declare function generateServerSeed(): string;
export declare function hashSeed(seed: string): string;
type WeightedEntry = CaseItem & {
    item: Item;
};
export declare function pickByWeight(entries: WeightedEntry[], clientSeed: string, nonce: number): WeightedEntry | undefined;
export declare function applyHyperDrop(caseData: Case): {
    triggered: boolean;
    multiplier: number;
};
export {};
//# sourceMappingURL=fairness.d.ts.map