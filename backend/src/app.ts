import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { customAlphabet } from "nanoid";
import type { LinkRecord, Store } from "./store.js";
import { isValidAlias, normalizeUrl } from "./url.js";

const makeCode = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
  6,
);

interface AppOptions {
  publicUrl?: string;
  corsOrigin?: string;
  rateLimitMax?: number;
  rateLimitWindow?: string;
}

function toLinkResponse(record: LinkRecord, publicUrl: string) {
  return {
    code: record.code,
    shortUrl: publicUrl ? `${publicUrl}/${record.code}` : `/${record.code}`,
    url: record.url,
    clicks: record.clicks,
    createdAt: record.createdAt,
  };
}

export async function createApp(store: Store, options: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false,
    bodyLimit: 1024 * 1024,
    trustProxy: true,
  });

  await app.register(cors, {
    origin: options.corsOrigin || "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Idempotency-Key"],
  });

  await app.register(rateLimit, {
    max: options.rateLimitMax ?? 60,
    timeWindow: options.rateLimitWindow || "1 minute",
    errorResponseBuilder: () => ({
      statusCode: 429,
      detail: "Too many requests",
    }),
  });

  app.addHook("onResponse", async (request, reply) => {
    const params = request.params as { code?: string } | undefined;
    console.log(
      JSON.stringify({
        method: request.method,
        code: params?.code || "",
        status: reply.statusCode,
        latency: reply.elapsedTime,
      }),
    );
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.post("/api/links", async (request, reply) => {
    const body = request.body as { url?: unknown; alias?: unknown };
    const url = normalizeUrl(body?.url);
    if (!url) {
      return reply.code(400).send({ detail: "A valid http(s) url is required" });
    }

    const header = request.headers["idempotency-key"];
    const idempotencyKey = typeof header === "string" ? header : null;
    if (idempotencyKey && idempotencyKey.length > 255) {
      return reply.code(400).send({ detail: "Idempotency-Key is too long" });
    }
    if (idempotencyKey) {
      const existing = await store.findByIdempotencyKey(idempotencyKey);
      if (existing) {
        return reply.code(200).send(toLinkResponse(existing, options.publicUrl || ""));
      }
    }

    const requestedAlias = body?.alias;
    let code: string;

    if (requestedAlias !== undefined && requestedAlias !== "") {
      if (!isValidAlias(requestedAlias)) {
        return reply.code(400).send({ detail: "Invalid alias" });
      }
      code = requestedAlias.trim();
      if (await store.findByCode(code)) {
        return reply.code(409).send({ detail: "Alias already in use" });
      }
    } else {
      do {
        code = makeCode();
      } while (await store.findByCode(code));
    }

    const record = await store.create({
      code,
      url,
      idempotencyKey,
    });
    return reply.code(201).send(toLinkResponse(record, options.publicUrl || ""));
  });

  app.get<{ Params: { code: string } }>("/:code", async (request, reply) => {
    const code = request.params.code;
    if (!isValidAlias(code)) {
      return reply.code(404).send({ detail: "Not found" });
    }
    const link = await store.findByCode(code);
    if (!link) {
      return reply.code(404).send({ detail: "Not found" });
    }
    await store.incrementClicks(code);
    return reply.redirect(link.url, 302);
  });

  return app;
}
