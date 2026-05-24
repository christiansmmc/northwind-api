export class Normalizer {
  async normalize(input: unknown): Promise<string> {
    if (typeof input === 'string') return input.trim().toLowerCase();
    return JSON.stringify(input ?? null);
  }
}
