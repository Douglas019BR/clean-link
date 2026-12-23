# encurtalink

Encurtador de links com QR Code. O projeto tem um frontend React/TypeScript e um backend real em TypeScript/Fastify com persistência em PostgreSQL.

## Funcionalidades

- Encurta URLs `http`/`https` com normalização e validação no cliente e no servidor.
- Código automático ou alias personalizado (`3–32` caracteres, reservados `api`, `api-docs`, `assets`, `health` bloqueados).
- QR Code real gerado no navegador, com cópia do link e download do QR.
- Histórico de links recentes no navegador e tema claro/escuro persistente.
- Página `/api-docs` com Swagger UI interativo a partir de `docs/openapi.json`.
- Backend com idempotência (`Idempotency-Key`), rate limit por IP, CORS, `/api/health` e logs sanitizados.

## Arquitetura

| Diretório / arquivo | Função |
| --- | --- |
| `src/` | Frontend Vite + React + TypeScript + Tailwind + shadcn-ui |
| `backend/` | API Fastify + TypeScript + `pg` (consultas parametrizadas) |
| `backend/db/` | Schema da tabela `links` e criação da role least-privilege |
| `Caddyfile` | Serve o SPA, faz proxy de `/api/*` e `/{code}`, confia apenas em IPs do Cloudflare |
| `docker-compose.yml` | Serviços `caddy`, `backend` e `postgres` |
| `docs/openapi.json` | Contrato OpenAPI 3.1 |
| `docs/deployment.md` | Guia de deploy e segurança |

## Requisitos

Node.js 20+, npm e PostgreSQL 16 (ou Docker).

## Desenvolvimento local

```bash
npm ci
```

Inicie o PostgreSQL e inicialize o schema e a role da aplicação:

```bash
docker run -d --name linkshort-postgres -p 127.0.0.1:55432:5432 \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=change-me -e POSTGRES_DB=linkshort \
  postgres:16-alpine

docker exec -i linkshort-postgres psql -U postgres -d linkshort < backend/db/01-schema.sql
docker exec -e POSTGRES_USER=postgres -e POSTGRES_DB=linkshort \
  -e POSTGRES_APP_USER=linkshort_app -e POSTGRES_PASSWORD=change-me \
  -i linkshort-postgres sh -s < backend/db/02-app-role.sh
```

Rode o backend (usa `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, ou `DATABASE_URL`):

```bash
export PGHOST=127.0.0.1 PGPORT=55432 PGUSER=linkshort_app PGPASSWORD=change-me PGDATABASE=linkshort
npm --prefix backend run dev
```

Em outro terminal, rode o frontend:

```bash
VITE_API_URL=http://localhost:8000 VITE_PUBLIC_URL=http://localhost:8000 npm run dev
```

## Deploy no seu servidor

```bash
cp .env.example .env
# edite DOMAIN e defina uma senha forte para POSTGRES_PASSWORD
docker compose up -d --build
```

O Caddy obtém TLS automaticamente e faz proxy para o backend; o backend conecta ao Postgres com a role `linkshort_app` (sem privilégios de superuser), e o volume `postgres_data` preserva os links. Detalhes de rate limiting, DDoS, Cloudflare e SQL injection em [docs/deployment.md](docs/deployment.md).

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `VITE_API_URL` | URL da API no build do frontend; `/` significa mesma origem |
| `VITE_PUBLIC_URL` | Host público dos links curtos; vazio usa a origem do navegador |
| `DOMAIN` | Domínio atendido pelo Caddy |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Bootstrap do Postgres |
| `POSTGRES_APP_USER` | Role least-privilege usada pelo backend |
| `PGHOST` / `PGPORT` / `PGUSER` / `PGPASSWORD` / `PGDATABASE` | Conexão do backend (ou `DATABASE_URL`) |
| `PUBLIC_URL` | Host público opcional no backend; se vazio, omite `shortUrl` |
| `CORS_ORIGIN` | Origem permitida quando frontend e backend estão em origens distintas |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW` | Limite por IP (padrão `60` por `1 minute`) |

## API

Contrato completo em [docs/openapi.json](docs/openapi.json) e na rota `/api-docs`.

```bash
curl -X POST http://localhost:8000/api/links \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: minha-chave-unica' \
  -d '{"url":"https://example.com","alias":"meu-link"}'

curl -I http://localhost:8000/meu-link   # 302 -> https://example.com
curl http://localhost:8000/api/health    # {"status":"ok"}
```

## Testes e qualidade

```bash
npm run check:all
```

Executa lint, Prettier, cspell, varredura de segredos, testes do frontend (Vitest + Testing Library) e do backend (Vitest + Fastify inject) e os builds de ambos.

## Comandos úteis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Frontend em modo desenvolvimento |
| `npm --prefix backend run dev` | Backend em modo desenvolvimento |
| `npm --prefix backend run migrate` | Cria a tabela `links` manualmente (admin) |
| `npm run build` / `npm --prefix backend run build` | Build de produção |
| `npm test` / `npm --prefix backend test` | Testes |
