#!/usr/bin/env bash
# Times the app's screens against the 200-member sample club, by hand
# (docs/screen-speed.md). Builds a database from the migrations with the sample club and
# a season of its content, puts PostgREST in front of it, serves the web build
# and opens each screen as each kind of member.
#
#   tools/screen-speed/run.sh [latencyMs] [cpuThrottle] [out.json]
#   tools/screen-speed/run.sh 90 4          # a phone in Perth, the club in Sydney
#   tools/screen-speed/run.sh 0 1           # the database and the app alone
#
# Needs a local Postgres 16 (PGHOST, PGUSER, PGPASSWORD; the user creates
# databases and roles), Node, the Playwright Chromium, and a web build from
# `npm run e2e:build`. Downloads PostgREST into $TMPDIR the first time.
# SKIP_DB=1 reuses the database from the last run; PLAN=<file> times another
# plan (plan-group.json: opening a small group from the Inbox, twice).
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
here="$root/tools/screen-speed"
latency=${1:-90}
cpu=${2:-4}
out=${3:-}
db=${SCREEN_SPEED_DB:-firstpass_screen_speed}
work=${TMPDIR:-/tmp}/firstpass-screen-speed
mkdir -p "$work"
export PGOPTIONS="${PGOPTIONS:-} -c client_min_messages=warning"
psql_q() { psql -X -q -v ON_ERROR_STOP=1 "$@"; }

if [ "${SKIP_DB:-}" != 1 ]; then
  echo "Building $db"
  psql_q -d postgres -c "drop database if exists $db" -c "create database $db" >/dev/null
  psql_q -d "$db" -f "$root/supabase/tests/setup/supabase-stubs.sql" >/dev/null
  for m in "$root"/supabase/migrations/*.sql; do
    sed 's/^create extension if not exists pg_net;//' "$m" | psql_q -d "$db" >/dev/null
  done
  psql_q -d "$db" -f "$root/supabase/tests/setup/seed-members.sql" >/dev/null
  psql_q -d "$db" -f "$root/supabase/tests/setup/large-club.sql" >/dev/null
  # Every feature switch on, from the app's own list.
  feats=$(grep -o "key: '[a-zA-Z0-9]*'" "$root/src/lib/club.tsx" | sed "s/key: '\(.*\)'/\1/" | tr '\n' ' ' | sed 's/ $//')
  psql_q -d "$db" -v feats="$feats" -f "$here/fill.sql"
  # PostgREST signs in as authenticator and reads who's asking from the token,
  # as Supabase does; the test stubs read the older one-setting form too.
  psql_q -d "$db" <<'SQL' >/dev/null
alter role authenticator login password 'screen-speed';
grant anon, authenticated, service_role to authenticator;
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
    current_setting('request.jwt.claims', true)::jsonb ->> 'sub')::uuid $$;
SQL
fi

postgrest="$work/postgrest"
if [ ! -x "$postgrest" ]; then
  curl -sSL -o "$work/postgrest.tar.xz" \
    https://github.com/PostgREST/postgrest/releases/download/v12.2.3/postgrest-v12.2.3-linux-static-x64.tar.xz
  tar -xf "$work/postgrest.tar.xz" -C "$work"
fi
cat >"$work/postgrest.conf" <<EOF
db-uri = "postgres://authenticator:screen-speed@${PGHOST:-localhost}:${PGPORT:-5432}/$db"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "screen-speed-local-only-secret-0123456789"
server-port = 3000
db-pool = 10
EOF
"$postgrest" "$work/postgrest.conf" >"$work/postgrest.log" 2>&1 &
rest=$!
node "$root/e2e/serve.mjs" "$root/e2e/web-build" 8123 >"$work/serve.log" 2>&1 &
web=$!
trap 'kill $rest $web 2>/dev/null || true' EXIT
sleep 3

node "$here/measure.cjs" "$latency" "$cpu" "${PLAN:-$here/plan.json}" ${out:+"$out"}
