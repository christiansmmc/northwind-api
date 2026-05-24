export interface RetryOptions {
  attempts: number;
  baseDelayMs: number;
  maxDelayMs?: number;
  jitter?: boolean;
}

export async function withRetry<T>(
  op: (attempt: number) => Promise<T>,
  opts: RetryOptions,
): Promise<T> {
  const { attempts, baseDelayMs, maxDelayMs = 10_000, jitter = true } = opts;
  let lastErr: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await op(i);
    } catch (err) {
      lastErr = err;
      if (i === attempts) break;
      const backoff = Math.min(baseDelayMs * 2 ** (i - 1), maxDelayMs);
      const delay = jitter ? backoff * (0.5 + Math.random() * 0.5) : backoff;
      await sleep(delay);
    }
  }
  throw lastErr;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
