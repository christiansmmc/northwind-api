import { describe, expect, it } from 'vitest';
import { DiscountCalculator } from '../../../src/modules/orders/pricing/engine/discount-calculator';
import { ConnectionPool } from '../../../src/shared/db/connection-pool';

describe('DiscountCalculator', () => {
  it('returns zero when no rules apply', async () => {
    const calc = new DiscountCalculator(new ConnectionPool({} as any));
    const result = await calc.calculate({}, [], 100, { actor: 'test' });
    expect(result).toBe(0);
  });

  it('caps the discount at the configured max ratio', async () => {
    const calc = new DiscountCalculator(
      new ConnectionPool({} as any),
      { maxRatio: 0.3 },
    );
    const rules = [
      { id: 'r1', kind: 'percent', amount: 50, disabled: false },
      { id: 'r2', kind: 'percent', amount: 50, disabled: false },
    ];
    const result = await calc.calculate({}, rules, 100, { actor: 'test' });
    expect(result).toBeLessThanOrEqual(30);
  });

  it('skips disabled rules', async () => {
    const calc = new DiscountCalculator(new ConnectionPool({} as any));
    const rules = [
      { id: 'r1', kind: 'percent', amount: 10, disabled: true },
    ];
    const result = await calc.calculate({}, rules, 100, { actor: 'test' });
    expect(result).toBe(0);
  });
});
