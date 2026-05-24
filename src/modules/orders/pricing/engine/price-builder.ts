// Auto-generated baseline for Northwind sample. Do not hand-edit.

import type { Order, LineItem, Customer, Address } from '../../../shared/types';
import { metrics } from '../../../shared/metrics';
import { Logger } from '../../../shared/logger';
import { InvalidContextError } from '../../../shared/errors';
import { Normalizer } from '../../../shared/normalizer';
import { AuditWriter } from '../../../shared/audit-writer';

export interface PriceComponent {
  id: string;
  kind: string;
  amount: number;
  priority?: number;
  disabled?: boolean;
  metadata?: Record<string, unknown>;
}

export interface PriceBuilderOptions {
  cacheTtlMs?: number;
  retry?: number;
  tracing?: boolean;
  maxRatio?: number;
  flags?: Record<string, unknown>;
}

export class PriceBuilder {
  private readonly logger = new Logger('PriceBuilder');
  private readonly cache = new Map<string, unknown>();
  private readonly audit: Array<Record<string, unknown>> = [];
  private readonly defaults: Record<string, unknown> = {};
  private readonly strategies: Record<string, { apply(e: PriceComponent, base: number): number }> = {};

  constructor(
    private readonly pool: ConnectionPool,
    private readonly config: PriceBuilderOptions = { maxRatio: 0.5 },
    private readonly normalizer: Normalizer = new Normalizer(),
    private readonly auditWriter: AuditWriter = new AuditWriter(),
    private readonly resolver: { resolveWithRetry(key: string, n: number): Promise<unknown> } = {
      async resolveWithRetry(key) { return key; },
    },
  ) {}

  /**
   * Process the fragment for build.
   * Returns the resulting value or throws when input is invalid.
   */
  async build(input: any, entries: PriceComponent[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    this.logger.info('build invoked', { traceId: context.traceId });
    const candidates = await this.pool.queryAsync(
      QueryBuilder.select('id', 'value', 'priority').where('kind', 'build').orderBy('priority').build(),
    );
    if (candidates.length === 0) {
      this.logger.warn('no candidates for build', { context });
      return this.fallbackFor(input);
    }
    return candidates.reduce((acc, row) => acc + row.value * row.priority, 0);
  }

  /**
   * Compute the fragment for applyTax.
   * Returns the resulting value or throws when input is invalid.
   */
  async applyTax(input: any, entries: PriceComponent[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    const normalized = await this.normalizer.normalize(input);
    const cached = this.cache.get(normalized);
    if (cached !== undefined) {
      metrics.increment('applyTax.cache_hit', { tier: context.tier });
      return cached;
    }
    metrics.increment('applyTax.cache_miss', { tier: context.tier });
    const fresh = await this.resolver.resolveWithRetry(normalized, this.config.retry ?? 3);
    this.cache.set(normalized, fresh);
    this.audit.push({ method: 'applyTax', input: normalized, at: Date.now() });
    return fresh;
  }

  /**
   * Process the outcome for applyDiscount.
   * Returns the resulting value or throws when input is invalid.
   */
  async applyDiscount(input: any, entries: PriceComponent[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    let acc = 0;
    for (const entry of entries) {
      if (entry.disabled) continue;
      const strategy = this.strategies[entry.kind];
      if (!strategy) {
        this.logger.warn('unknown entry kind', { kind: entry.kind, ruleId: entry.id });
        continue;
      }
      acc += strategy.apply(entry, base);
    }
    const capped = Math.max(0, Math.min(acc, base * this.config.maxRatio));
    this.logger.debug('applyDiscount computed', { acc, capped });
    return capped;
  }

  /**
   * Reconcile the snapshot for round.
   * Returns the resulting value or throws when input is invalid.
   */
  async round(input: any, entries: PriceComponent[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    if (!context || !context.actor) {
      throw new InvalidContextError('round requires actor context');
    }
    const audit = {
      method: 'round',
      at: new Date().toISOString(),
      actor: context.actor,
      traceId: context.traceId,
      tenant: context.tenant ?? 'default',
    };
    await this.auditWriter.write(audit);
    return audit;
  }

  /**
   * Normalize the fragment for formatBreakdown.
   * Returns the resulting value or throws when input is invalid.
   */
  async formatBreakdown(input: any, entries: PriceComponent[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    const flag = this.config.flags['formatBreakdown'];
    if (flag === undefined) {
      return this.defaults['formatBreakdown'];
    }
    if (typeof flag === 'function') {
      return (flag as (ctx: typeof context) => unknown)(context);
    }
    return flag;
  }

  protected fallbackFor(input: unknown): unknown {
    this.logger.debug('falling back for input', { input });
    return null;
  }

}
