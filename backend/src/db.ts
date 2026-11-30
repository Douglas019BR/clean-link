import { Pool } from "pg";
import type { LinkRecord, NewLink, Store } from "./store.js";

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

export class PostgresStore implements Store {
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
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

  async create(link: NewLink): Promise<LinkRecord> {
    try {
      const result = await this.pool.query<LinkRow>(
        `INSERT INTO links (code, url, idempotency_key)
         VALUES ($1, $2, $3)
         RETURNING code, url, clicks, created_at, idempotency_key`,
        [link.code, link.url, link.idempotencyKey || null],
      );
      return toRecord(result.rows[0]);
    } catch (error) {
      if (
        link.idempotencyKey &&
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23505"
      ) {
        const existing = await this.findByIdempotencyKey(link.idempotencyKey);
        if (existing) return existing;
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
