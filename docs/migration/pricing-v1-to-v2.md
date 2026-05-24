# Migrating from pricing v1 to v2

This document captures everything callers need to know to move off the
v1 `DiscountCalculator` API. Read it end-to-end before touching call
sites — the new contract is async, takes a trace context, and surfaces
a structured `CompositionResult` rather than a single number.

## TL;DR

- `calculate()` returns `Promise<CompositionResult>` instead of `Promise<number>`.
- All inputs accept an optional `TraceContext`. Pass one through if
  you're already inside a request handler.
- `applyRule()` is gone. Use the strategy registry via
  `composer.compose()` instead.
- Per-rule logic now lives in `src/modules/orders/pricing/strategies/`.
  Each `DiscountStrategy` exports an `apply(rule, base)` function.
- The audit trail is now written through `AuditWriter`. Don't push
  raw entries into the calculator's internal buffer.

## What changed in the public surface

### v1

```ts
import { DiscountCalculator } from '@northwind/api/modules/orders/pricing';

const calc = new DiscountCalculator(pool, rules);
const discount = await calc.calculate({
  customerId: order.customerId,
  orderTotal: order.total,
  itemCount: order.lines.length,
  customerTier: customer.tier,
});

order.total -= discount;
```

### v2

```ts
import { DiscountCalculator } from '@northwind/api/modules/orders/pricing';
import { Composer } from '@northwind/api/modules/orders/pricing/engine/composition';
import { defaultStrategyRegistry } from '@northwind/api/modules/orders/pricing/engine/registry';
import { newTraceContext } from '@northwind/api/shared/tracing';

const composer = new Composer(defaultStrategyRegistry());
const calc = new DiscountCalculator(pool, { maxRatio: 0.5 });

const trace = newTraceContext(actor, tenant);
const result = await calc.calculate(
  { customerId: order.customerId },
  rules,
  order.total,
  { actor: actor.id, traceId: trace.traceId },
);

order.total -= result.total;
```

The composer is reusable across requests; create it once at startup,
not on each call.

## Strategy registration

Strategies are registered explicitly. The default registry covers the
three built-in shapes:

| Kind     | Class             |
| -------- | ----------------- |
| percent  | `PercentStrategy` |
| fixed    | `FixedStrategy`   |
| tiered   | `TieredStrategy`  |

To add a strategy:

```ts
import { registerStrategy } from '@northwind/api/modules/orders/pricing/engine/registry';
import type { DiscountStrategy } from '@northwind/api/modules/orders/pricing/strategies/percent-strategy';

class FreeShippingStrategy implements DiscountStrategy {
  readonly kind = 'free_shipping';

  apply(rule, base) {
    return Math.min(rule.amount, base);
  }

  describe() {
    return 'Applies a flat shipping credit.';
  }
}

const registry = defaultStrategyRegistry();
registerStrategy(registry, new FreeShippingStrategy());
```

`registerStrategy` throws if the kind is already present, so the
collection stays deterministic.

## Tracing

Every method on the new calculator accepts a `context` object with at
least an `actor` field. If you have a `TraceContext` already, pass it
through:

```ts
const result = await calc.calculate(input, rules, base, {
  actor: ctx.actor,
  traceId: ctx.traceId,
  tenant: ctx.tenant,
});
```

The calculator writes audit entries through `AuditWriter`, which
batches up to 100 entries before flushing. Tests can stub this out by
passing an empty writer.

## Error handling

v1 threw a generic `Error` on missing rules. v2 distinguishes two
cases:

- `InvalidContextError` — caller did not provide an `actor`.
- Empty result — no rules matched; the calculator returns
  `{ total: 0, applied: [], capped: false }` rather than throwing.

Update any `try/catch` that previously swallowed missing-rule errors
silently — the new behaviour is a successful zero, which may surface
upstream as a bug if the caller was relying on the throw.

## Database calls

The pricing module now uses `pool.queryAsync()` for all read paths.
The old `pool.query()` synchronous shim is still present for
non-pricing code but will be removed in a follow-up. If you wrote a
custom pricing rule fetcher, switch to `queryAsync` now to avoid the
deprecation warning in the logs.

## Caching

Caches are now per-instance and keyed by the normalized input string.
The old global cache is gone. If you're running multiple instances of
the calculator for tenant isolation, you don't need to do anything
extra — each instance has its own cache.

To bust the cache manually:

```ts
calc['cache'].clear();
```

(There isn't a public method for this yet — happy to add one if
callers actually need it.)

## Rollout plan

1. Land this PR behind the `pricing.v2_enabled` feature flag (default
   off).
2. Enable for `internal-staging` and run the soak test suite for
   24 hours.
3. Promote to `production` for tenant `acme-corp` first (lowest
   discount volume).
4. Roll out tenant-by-tenant, watching the `pricing.cap_hit_rate`
   metric for unexpected jumps.
5. Once all tenants are on v2, delete the flag and the v1 code paths
   in a follow-up PR.

## Questions

Ping `@christian` in `#team-orders` if any of the above isn't clear,
or leave a comment on this PR.
