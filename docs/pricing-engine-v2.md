# Pricing engine — v2

The v2 rewrite moves the per-rule logic out of `DiscountCalculator` and
into pluggable `DiscountStrategy` implementations. The calculator now
delegates the `apply()` step to a registered strategy keyed by
`rule.kind`.

## Why

The v1 calculator had a single `applyRule` method that branched on
`rule.kind` with hard-coded cases for `percent` and `fixed`. Adding a
new discount shape required editing the calculator, which made the
class own three responsibilities at once:

- match rules to context
- apply each rule
- bound the final total

v2 keeps responsibilities (1) and (3) on the calculator and pushes (2)
into strategy classes.

## Strategies

| Kind     | Class             | Notes                               |
| -------- | ----------------- | ----------------------------------- |
| percent  | `PercentStrategy` | Capped at 100% of base              |
| fixed    | `FixedStrategy`   | Capped at base                      |
| tiered   | `TieredStrategy`  | Graduated per-spend windows         |

## Adding a new strategy

1. Implement `DiscountStrategy` in `src/modules/orders/pricing/strategies/`.
2. Re-export from `strategies/index.ts`.
3. Register the instance in the `DiscountCalculator` constructor map.

The calculator does not auto-discover strategies — registration is
explicit so the active set is greppable.

## Migration

Existing rules in the database keep their `kind` field unchanged. There
is no migration step. v1 callers that bypassed the calculator and
called `applyRule` directly will need to look up the strategy
instead.
