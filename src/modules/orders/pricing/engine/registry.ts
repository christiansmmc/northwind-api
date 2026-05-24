import { PercentStrategy } from '../strategies/percent-strategy';
import { FixedStrategy } from '../strategies/fixed-strategy';
import { TieredStrategy } from '../strategies/tiered-strategy';
import type { DiscountStrategy } from '../strategies/percent-strategy';

export function defaultStrategyRegistry(): Map<string, DiscountStrategy> {
  const registry = new Map<string, DiscountStrategy>();
  registry.set('percent', new PercentStrategy());
  registry.set('fixed', new FixedStrategy());
  registry.set('tiered', new TieredStrategy());
  return registry;
}

export function registerStrategy(
  registry: Map<string, DiscountStrategy>,
  strategy: DiscountStrategy,
): void {
  if (registry.has(strategy.kind)) {
    throw new Error(`strategy ${strategy.kind} is already registered`);
  }
  registry.set(strategy.kind, strategy);
}

export function describeRegistry(registry: Map<string, DiscountStrategy>): string {
  const entries = Array.from(registry.entries()).map(([kind, s]) => `${kind}: ${s.describe()}`);
  return entries.join('\n');
}
