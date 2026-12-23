#!/bin/sh
set -e
app_user="${POSTGRES_APP_USER:-linkshort_app}"
escaped_password=$(printf '%s' "$POSTGRES_PASSWORD" | sed "s/'/''/g")
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${app_user}') THEN
    CREATE ROLE ${app_user} LOGIN PASSWORD '${escaped_password}';
  END IF;
END
\$\$;
GRANT USAGE ON SCHEMA public TO ${app_user};
GRANT SELECT, INSERT, UPDATE ON TABLE links TO ${app_user};
SQL
