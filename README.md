# Northwind API

Sample backend for the Northwind reference application. Owns orders, pricing, inventory, customer profiles and shipping coordination.

## Layout

- `src/modules/orders/**` — order lifecycle, pricing engine and validation
- `src/modules/inventory/**` — stock checks, reservations and warehouse routing
- `src/modules/customers/**` — profiles and segmentation
- `src/modules/shipping/**` — carrier adapters and tracking
- `src/shared/**` — db pool, http router, logger, metrics

## Running

```
pnpm install
pnpm test
pnpm build
```
