#!/usr/bin/env bash

set -u

repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  printf '%s\n' 'Could not locate the repository root.' >&2
  exit 2
}
cd "$repo_root" || exit 2

if output=$(npm run check:quick 2>&1); then
  printf '%s\n' "$output"
else
  status=$?
  printf 'npm run check:quick failed (exit %s):\n%s\n' "$status" "$output" >&2
  exit 2
fi

if output=$(cd "$repo_root/backend" && ./gradlew check-quick 2>&1); then
  printf '%s\n' "$output"
else
  status=$?
  printf './gradlew check-quick failed (exit %s):\n%s\n' "$status" "$output" >&2
  exit 2
fi