export interface NewLink {
  code: string;
  url: string;
  idempotencyKey?: string | null;
}

export interface LinkRecord {
  code: string;
  url: string;
  clicks: number;
  createdAt: string;
  idempotencyKey?: string | null;
}

export type CreateResult =
  | { status: "created"; record: LinkRecord }
  | { status: "replayed"; record: LinkRecord }
  | { status: "code-conflict" };

export interface Store {
  findByCode(code: string): Promise<LinkRecord | undefined>;
  findByIdempotencyKey(key: string): Promise<LinkRecord | undefined>;
  create(link: NewLink): Promise<CreateResult>;
  incrementClicks(code: string): Promise<void>;
  close(): Promise<void>;
}

export class MemoryStore implements Store {
  private links = new Map<string, LinkRecord>();

  async findByCode(code: string): Promise<LinkRecord | undefined> {
    return this.links.get(code);
  }

  async findByIdempotencyKey(key: string): Promise<LinkRecord | undefined> {
    return [...this.links.values()].find((link) => link.idempotencyKey === key);
  }

  async create(link: NewLink): Promise<CreateResult> {
    if (this.links.has(link.code)) return { status: "code-conflict" };
    if (link.idempotencyKey) {
      const existing = await this.findByIdempotencyKey(link.idempotencyKey);
      if (existing) return { status: "replayed", record: existing };
    }

    const record: LinkRecord = {
      code: link.code,
      url: link.url,
      clicks: 0,
      createdAt: new Date().toISOString(),
      idempotencyKey: link.idempotencyKey || null,
    };
    this.links.set(link.code, record);
    return { status: "created", record };
  }

  async incrementClicks(code: string): Promise<void> {
    const link = this.links.get(code);
    if (link) link.clicks += 1;
  }

  async close(): Promise<void> {
    this.links.clear();
  }

  clear(): void {
    this.links.clear();
  }
}
