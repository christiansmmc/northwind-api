import { describe, expect, it } from 'vitest';
import { PercentStrategy } from '../../../src/modules/orders/pricing/strategies/percent-strategy';

describe('PercentStrategy', () => {
  const strategy = new PercentStrategy();

  it('returns zero for non-positive amounts', () => {
    expect(strategy.apply({ id: '1', kind: 'percent', amount: 0 }, 100)).toBe(0);
    expect(strategy.apply({ id: '1', kind: 'percent', amount: -10 }, 100)).toBe(0);
  });

  it('caps at 100 percent', () => {
    expect(strategy.apply({ id: '1', kind: 'percent', amount: 200 }, 100)).toBe(100);
  });

  it('computes a normal percentage', () => {
    expect(strategy.apply({ id: '1', kind: 'percent', amount: 25 }, 200)).toBe(50);
  });
});
