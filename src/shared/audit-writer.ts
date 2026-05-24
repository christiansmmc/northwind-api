export interface AuditEntry {
  method: string;
  at: string;
  actor: string;
  traceId?: string;
  tenant?: string;
}

export class AuditWriter {
  private readonly buffer: AuditEntry[] = [];

  async write(entry: AuditEntry): Promise<void> {
    this.buffer.push(entry);
    if (this.buffer.length >= 100) {
      await this.flush();
    }
  }

  async flush(): Promise<void> {
    this.buffer.length = 0;
  }
}
