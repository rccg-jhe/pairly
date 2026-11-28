#!/usr/bin/env bash
# Author: Peter James
# Last Updated: 2026-11-28
# Builds Pairly's deployment ZIP on macOS or Linux with Node 24, npm and zip.
# Run from any directory: bash /path/to/pairly/scripts/package-azure.sh [output.zip]
set -euo pipefail
project_dir="$(cd "$(dirname "$0")/.." && pwd)"
output_file="${1:-$project_dir/pairly-azure.zip}"
stage_dir="$(mktemp -d)"
trap 'rm -rf "$stage_dir"' EXIT
npm --prefix "$project_dir/frontend" ci --include=dev --no-audit --no-fund
npm --prefix "$project_dir/frontend" run build
mkdir "$stage_dir/app"
for entry in app.js package.json package-lock.json config middleware models realtime routes services utils; do
  cp -R "$project_dir/backend/$entry" "$stage_dir/app/"
done
cp -R "$project_dir/frontend/dist" "$stage_dir/app/public"
cp "$project_dir/LICENSE" "$project_dir/AZURE-UPGRADE.md" "$stage_dir/app/"
(cd "$stage_dir/app" && zip -qr "$stage_dir/package.zip" .)
mv "$stage_dir/package.zip" "$output_file"
printf 'Created %s\n' "$output_file"
