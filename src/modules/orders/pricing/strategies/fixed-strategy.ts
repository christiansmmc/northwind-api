import type { DiscountRule } from '../engine/discount-calculator';
import type { DiscountStrategy } from './percent-strategy';

export class FixedStrategy implements DiscountStrategy {
  readonly kind = 'fixed';

  apply(rule: DiscountRule, base: number): number {
    if (rule.amount <= 0) {
      return 0;
    }
    return Math.min(rule.amount, base);
  }

  describe(): string {
    return 'Subtracts a flat amount from the eligible base, capped at the base value.';
  }
}
