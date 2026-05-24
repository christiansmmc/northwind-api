import { describe, expect, it } from 'vitest';
import { Composer } from '../../../src/modules/orders/pricing/engine/composition';
import { defaultStrategyRegistry } from '../../../src/modules/orders/pricing/engine/registry';

describe('Composer', () => {
  const registry = defaultStrategyRegistry();
  const composer = new Composer(registry, 3, 0.5);

  it('composes empty rule list into zero', () => {
    const result = composer.compose([], 100, {
      customerId: 'c1', orderTotal: 100, itemCount: 1, appliedSoFar: 0,
    });
    expect(result.total).toBe(0);
    expect(result.capped).toBe(false);
  });

  it('caps stacked discounts to maxRatio of base', () => {
    const rules = [
      { id: '1', kind: 'percent', amount: 40, disabled: false },
      { id: '2', kind: 'percent', amount: 40, disabled: false },
    ];
    const result = composer.compose(rules, 100, {
      customerId: 'c1', orderTotal: 100, itemCount: 1, appliedSoFar: 0,
    });
    expect(result.capped).toBe(true);
    expect(result.total).toBe(50);
  });

  it('skips disabled rules and unregistered kinds', () => {
    const rules = [
      { id: '1', kind: 'percent', amount: 10, disabled: true },
      { id: '2', kind: 'mystery', amount: 99, disabled: false },
      { id: '3', kind: 'fixed', amount: 5, disabled: false },
    ];
    const result = composer.compose(rules, 100, {
      customerId: 'c1', orderTotal: 100, itemCount: 1, appliedSoFar: 0,
    });
    expect(result.total).toBe(5);
  });

  it('honours maxStacked', () => {
    const composer2 = new Composer(registry, 1);
    const rules = [
      { id: '1', kind: 'percent', amount: 10, disabled: false },
      { id: '2', kind: 'percent', amount: 10, disabled: false },
    ];
    const result = composer2.compose(rules, 100, {
      customerId: 'c1', orderTotal: 100, itemCount: 1, appliedSoFar: 0,
    });
    expect(result.applied).toHaveLength(1);
  });
});
