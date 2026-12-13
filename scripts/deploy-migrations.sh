#!/usr/bin/env bash
# Applies new migrations to the linked Supabase project, used by the
# "Deploy migrations" workflow. Stops before anything can lose data unless
# Matt's data-loss-approved label was on the pull request that added it, or
# ALLOW_DATA_LOSS=true. FIRST_RUN_OK=true lets an empty database (the test
# project, or a brand-new live project) take every migration. Extra arguments
# (such as --remote=<database url>) go to the CLI in place of --remote.
set -euo pipefail

# Since version 3 the CLI works on a local database unless told otherwise, so
# every command here names the linked project (proved on the test project with
# 3.6.0, 13 December 2026). --yes because the CLI refuses to change a hosted
# project from a workflow without it.
if [ "$#" -eq 0 ]; then
  set -- --remote
fi

if [ -n "${ALREADY_APPLIED:-}" ]; then
  if ! [[ "$ALREADY_APPLIED" =~ ^[0-9]{14}([[:space:]]+[0-9]{14})*$ ]]; then
    echo "::error::Already applied must be migration versions like 20261007030000, separated by spaces."
    exit 1
  fi
  # Unquoted on purpose: one argument per version.
  # shellcheck disable=SC2086
  supabase migration repair --status applied $ALREADY_APPLIED --yes "$@"
fi

# JSON, because the plain-text list goes to stderr and its format changes
# between environments (in GitHub Actions stdout only said "Finished").
#
# --include-all: two pull requests can merge in the opposite order to their
# migration versions (PR #44's 20261008020000 merged after PR #43's
# 20261008030000). Without it the CLI refuses to apply the older one, and the
# deploy stops with no message.
if ! supabase db push --dry-run --include-all --output-format json "$@" > dry-run.json; then
  # The CLI writes its error into the JSON output, so show it.
  cat dry-run.json
  echo "::error::The dry run failed. Nothing was applied."
  exit 1
fi
cat dry-run.json
pending=$(python3 -c '
import json, sys
result = json.load(open("dry-run.json"))
if not isinstance(result.get("migrations"), list):
    sys.exit("The dry run did not list its migrations.")
print("\n".join(sorted(result["migrations"])))
')

if [ -z "$pending" ]; then
  echo "The database is up to date."
  exit 0
fi

# sed rather than head: head exits after one line, and with pipefail the
# broken pipe it leaves sort can fail the deploy (it did after PR #177).
first=$(ls supabase/migrations | sort | sed -n 1p)
if grep -qx "$first" <<<"$pending"; then
  # FIRST_RUN_OK is set for the test project, which starts empty, and for the
  # live project only when Matt ticks "New live project" on a manual run. When
  # none of the migrations have run there is no data to lose, so it takes them
  # all, including older ones the checks flag that were already approved for
  # the live database. New ones are still checked on their way to live.
  if [ "${FIRST_RUN_OK:-false}" = "true" ] && [ "$(wc -l <<<"$pending")" -eq "$(ls supabase/migrations | wc -l)" ]; then
    echo "The database is empty, so every migration is applied."
    supabase db push --include-all --yes "$@"
    exit 0
  fi
  echo "::error::Supabase has no record of any migrations, so this would rerun them all."
  echo "Run this workflow by hand and list the versions already run in the SQL editor under 'Already applied'."
  echo "If the live project is brand new and empty, Matt can run it by hand with 'New live project' ticked instead."
  exit 1
fi

# Security problems always stop the deploy; there is no setting to skip this.
# shellcheck disable=SC2046
if ! python3 scripts/check-migration-security.py $(sed 's|^|supabase/migrations/|' <<<"$pending"); then
  echo "::error::Nothing was applied. Fix the migration in a new pull request."
  exit 1
fi

if [ "${ALLOW_DATA_LOSS:-false}" != "true" ]; then
  # Each migration that can lose data needs Matt's data-loss-approved label on
  # the pull request that added it (scripts/check-data-loss-approval.py).
  flagged=()
  while read -r version; do
    if ! python3 scripts/check-migrations.py "supabase/migrations/$version"; then
      flagged+=("supabase/migrations/$version")
    fi
  done <<<"$pending"
  if [ "${#flagged[@]}" -gt 0 ] && ! python3 scripts/check-data-loss-approval.py "${flagged[@]}"; then
    echo "::error::Nothing was applied. If Matt agrees to this, he runs the workflow by hand with 'Allow data loss' ticked. (His data-loss-approved label only counts when it was on the pull request before it merged.)"
    exit 1
  fi
fi

supabase db push --include-all --yes "$@"
