import type { DiscountRule } from '../engine/discount-calculator';
import type { DiscountStrategy } from './percent-strategy';

export interface TieredRuleMetadata {
  tiers: Array<{ from: number; to?: number; amount: number }>;
}

export class TieredStrategy implements DiscountStrategy {
  readonly kind = 'tiered';

  apply(rule: DiscountRule, base: number): number {
    const meta = (rule.metadata ?? {}) as TieredRuleMetadata;
    if (!meta.tiers || meta.tiers.length === 0) {
      return 0;
    }
    let remaining = base;
    let discount = 0;
    for (const tier of meta.tiers) {
      const ceiling = tier.to ?? Number.POSITIVE_INFINITY;
      const window = Math.max(0, Math.min(remaining, ceiling - tier.from));
      discount += window * (tier.amount / 100);
      remaining -= window;
      if (remaining <= 0) {
        break;
      }
    }
    return Math.round(discount * 100) / 100;
  }

  describe(): string {
    return 'Applies graduated percentage discounts per spend tier.';
  }
}
