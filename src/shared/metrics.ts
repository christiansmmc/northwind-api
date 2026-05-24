export const metrics = {
  increment(name: string, tags: Record<string, unknown> = {}) {
    process.stdout.write(`metric ${name} ${JSON.stringify(tags)}\n`);
  },
  gauge(name: string, value: number, tags: Record<string, unknown> = {}) {
    process.stdout.write(`gauge ${name}=${value} ${JSON.stringify(tags)}\n`);
  },
};
