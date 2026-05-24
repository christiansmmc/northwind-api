import type { DiscountRule } from './discount-calculator';
import type { DiscountStrategy } from '../strategies/percent-strategy';

export interface CompositionContext {
  customerId: string;
  orderTotal: number;
  itemCount: number;
  appliedSoFar: number;
  traceId?: string;
}

export interface CompositionResult {
  applied: Array<{ ruleId: string; amount: number; reason: string }>;
  total: number;
  capped: boolean;
}

export class Composer {
  constructor(
    private readonly strategies: Map<string, DiscountStrategy>,
    private readonly maxStacked: number = 3,
    private readonly maxRatio: number = 0.5,
  ) {}

  compose(rules: DiscountRule[], base: number, ctx: CompositionContext): CompositionResult {
    const eligible = rules.filter((r) => !r.disabled).slice(0, this.maxStacked);
    const applied: CompositionResult['applied'] = [];
    let remaining = base;
    let total = 0;
    for (const rule of eligible) {
      const strategy = this.strategies.get(rule.kind);
      if (!strategy) {
        applied.push({ ruleId: rule.id, amount: 0, reason: `no strategy for ${rule.kind}` });
        continue;
      }
      const amount = strategy.apply(rule, remaining);
      applied.push({ ruleId: rule.id, amount, reason: strategy.describe() });
      total += amount;
      remaining -= amount;
      if (remaining <= 0) break;
    }
    const cap = base * this.maxRatio;
    const capped = total > cap;
    return {
      applied,
      total: capped ? cap : total,
      capped,
    };
  }

  explain(result: CompositionResult): string {
    const lines = [
      `Composition produced ${result.applied.length} entries.`,
      `Total discount: ${result.total.toFixed(2)} (capped: ${result.capped}).`,
    ];
    for (const a of result.applied) {
      lines.push(`- rule ${a.ruleId} → ${a.amount.toFixed(2)} (${a.reason})`);
    }
    return lines.join('\n');
  }
}
