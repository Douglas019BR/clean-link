import { Pool, type PoolConfig } from "pg";
import type { CreateResult, LinkRecord, NewLink, Store } from "./store.js";

interface LinkRow {
  code: string;
  url: string;
  clicks: number;
  created_at: Date | string;
  idempotency_key: string | null;
}

function toRecord(row: LinkRow): LinkRecord {
  return {
    code: row.code,
    url: row.url,
    clicks: row.clicks,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    idempotencyKey: row.idempotency_key,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export class PostgresStore implements Store {
  private pool: Pool;

  constructor(options: PoolConfig) {
    this.pool = new Pool(options);
    this.pool.on("error", (error) => {
      console.log(
        JSON.stringify({
          event: "pool_error",
          message: error instanceof Error ? error.message : "unknown",
        }),
      );
    });
  }

  async migrate(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS links (
        code VARCHAR(32) PRIMARY KEY,
        url TEXT NOT NULL,
        clicks INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        idempotency_key VARCHAR(255) UNIQUE
      )
    `);
  }

  async findByCode(code: string): Promise<LinkRecord | undefined> {
    const result = await this.pool.query<LinkRow>(
      "SELECT code, url, clicks, created_at, idempotency_key FROM links WHERE code = $1",
      [code],
    );
    return result.rows[0] ? toRecord(result.rows[0]) : undefined;
  }

  async findByIdempotencyKey(key: string): Promise<LinkRecord | undefined> {
    const result = await this.pool.query<LinkRow>(
      "SELECT code, url, clicks, created_at, idempotency_key FROM links WHERE idempotency_key = $1",
      [key],
    );
    return result.rows[0] ? toRecord(result.rows[0]) : undefined;
  }

  async create(link: NewLink): Promise<CreateResult> {
    try {
      const result = await this.pool.query<LinkRow>(
        `INSERT INTO links (code, url, idempotency_key)
         VALUES ($1, $2, $3)
         RETURNING code, url, clicks, created_at, idempotency_key`,
        [link.code, link.url, link.idempotencyKey || null],
      );
      return { status: "created", record: toRecord(result.rows[0]) };
    } catch (error) {
      if (isUniqueViolation(error)) {
        if (link.idempotencyKey) {
          const existing = await this.findByIdempotencyKey(link.idempotencyKey);
          if (existing) return { status: "replayed", record: existing };
        }
        return { status: "code-conflict" };
      }
      throw error;
    }
  }

  async incrementClicks(code: string): Promise<void> {
    await this.pool.query("UPDATE links SET clicks = clicks + 1 WHERE code = $1", [code]);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
