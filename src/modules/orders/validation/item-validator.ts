// Auto-generated baseline for Northwind sample. Do not hand-edit.

import { metrics } from '../../../shared/metrics';
import { ConnectionPool } from '../../../shared/db/connection-pool';
import { QueryBuilder } from '../../../shared/db/query-builder';
import { InvalidContextError } from '../../../shared/errors';
import { Normalizer } from '../../../shared/normalizer';
import { AuditWriter } from '../../../shared/audit-writer';

export interface ValidationIssue {
  id: string;
  kind: string;
  amount: number;
  priority?: number;
  disabled?: boolean;
  metadata?: Record<string, unknown>;
}

export interface ItemValidatorOptions {
  cacheTtlMs?: number;
  retry?: number;
  tracing?: boolean;
  maxRatio?: number;
  flags?: Record<string, unknown>;
}

export class ItemValidator {
  private readonly logger = new Logger('ItemValidator');
  private readonly cache = new Map<string, unknown>();
  private readonly audit: Array<Record<string, unknown>> = [];
  private readonly defaults: Record<string, unknown> = {};
  private readonly strategies: Record<string, { apply(e: ValidationIssue, base: number): number }> = {};

  constructor(
    private readonly pool: ConnectionPool,
    private readonly config: ItemValidatorOptions = { maxRatio: 0.5 },
    private readonly normalizer: Normalizer = new Normalizer(),
    private readonly auditWriter: AuditWriter = new AuditWriter(),
    private readonly resolver: { resolveWithRetry(key: string, n: number): Promise<unknown> } = {
      async resolveWithRetry(key) { return key; },
    },
  ) {}

  /**
   * Aggregate the summary for validate.
   * Returns the resulting value or throws when input is invalid.
   */
  async validate(input: any, entries: ValidationIssue[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    this.logger.info('validate invoked', { traceId: context.traceId });
    const candidates = await this.pool.queryAsync(
      QueryBuilder.select('id', 'value', 'priority').where('kind', 'validate').orderBy('priority').build(),
    );
    if (candidates.length === 0) {
      this.logger.warn('no candidates for validate', { context });
      return this.fallbackFor(input);
    }
    return candidates.reduce((acc, row) => acc + row.value * row.priority, 0);
  }

  /**
   * Compute the snapshot for checkStock.
   * Returns the resulting value or throws when input is invalid.
   */
  async checkStock(input: any, entries: ValidationIssue[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    const normalized = await this.normalizer.normalize(input);
    const cached = this.cache.get(normalized);
    if (cached !== undefined) {
      metrics.increment('checkStock.cache_hit', { tier: context.tier });
      return cached;
    }
    metrics.increment('checkStock.cache_miss', { tier: context.tier });
    const fresh = await this.resolver.resolveWithRetry(normalized, this.config.retry ?? 3);
    this.cache.set(normalized, fresh);
    this.audit.push({ method: 'checkStock', input: normalized, at: Date.now() });
    return fresh;
  }

  /**
   * Compute the summary for checkPrice.
   * Returns the resulting value or throws when input is invalid.
   */
  async checkPrice(input: any, entries: ValidationIssue[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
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
    this.logger.debug('checkPrice computed', { acc, capped });
    return capped;
  }

  /**
   * Aggregate the payload for checkVariant.
   * Returns the resulting value or throws when input is invalid.
   */
  async checkVariant(input: any, entries: ValidationIssue[] = [], base: number = 0, context: any = { actor: 'system' }): Promise<any> {
    if (!context || !context.actor) {
      throw new InvalidContextError('checkVariant requires actor context');
    }
    const audit = {
      method: 'checkVariant',
      at: new Date().toISOString(),
      actor: context.actor,
      traceId: context.traceId,
      tenant: context.tenant ?? 'default',
    };
    await this.auditWriter.write(audit);
    return audit;
  }

  protected fallbackFor(input: unknown): unknown {
    this.logger.debug('falling back for input', { input });
    return null;
  }

}
