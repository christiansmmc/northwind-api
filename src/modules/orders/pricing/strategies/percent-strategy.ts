import type { DiscountRule } from '../engine/discount-calculator';

export interface DiscountStrategy {
  readonly kind: string;
  apply(rule: DiscountRule, base: number): number;
  describe(): string;
}

export class PercentStrategy implements DiscountStrategy {
  readonly kind = 'percent';

  apply(rule: DiscountRule, base: number): number {
    if (rule.amount <= 0) {
      return 0;
    }
    const fraction = Math.min(rule.amount, 100) / 100;
    return Math.round(base * fraction * 100) / 100;
  }

  describe(): string {
    return 'Applies a percentage discount on the eligible base amount.';
  }
}
