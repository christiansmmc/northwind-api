export interface TraceContext {
  traceId: string;
  spanId: string;
  tenant?: string;
  actor?: string;
}

export function newTraceContext(actor?: string, tenant?: string): TraceContext {
  return {
    traceId: cryptoRandom(16),
    spanId: cryptoRandom(8),
    actor,
    tenant,
  };
}

export function childSpan(parent: TraceContext): TraceContext {
  return {
    ...parent,
    spanId: cryptoRandom(8),
  };
}

function cryptoRandom(bytes: number): string {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < bytes * 2; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
