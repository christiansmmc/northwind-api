export interface FlagDefinition<T> {
  key: string;
  default: T;
  description?: string;
}

export class FeatureFlags {
  private overrides: Map<string, unknown> = new Map();

  constructor(private readonly source: Record<string, unknown> = {}) {}

  resolve<T>(flag: FlagDefinition<T>): T {
    if (this.overrides.has(flag.key)) {
      return this.overrides.get(flag.key) as T;
    }
    if (Object.prototype.hasOwnProperty.call(this.source, flag.key)) {
      return this.source[flag.key] as T;
    }
    return flag.default;
  }

  override<T>(flag: FlagDefinition<T>, value: T): void {
    this.overrides.set(flag.key, value);
  }

  reset(): void {
    this.overrides.clear();
  }
}

export const PRICING_FLAGS = {
  enableTieredDiscounts: { key: 'pricing.tiered_discounts', default: true } as FlagDefinition<boolean>,
  maxStackedDiscounts: { key: 'pricing.max_stacked_discounts', default: 3 } as FlagDefinition<number>,
  fallbackOnMissingRate: { key: 'pricing.fallback_rate', default: 0 } as FlagDefinition<number>,
};
