#!/usr/bin/env bash
# Uploads the UNTOLD products to the live site's New Arrival section. Safe to run again: existing SKUs are skipped.
set -euo pipefail
cd "$(dirname "$0")/.."

read -r -p "Live admin email: " ADMIN_EMAIL
read -r -s -p "Live admin password (stays hidden): " ADMIN_PASSWORD
echo

BASE="${BASE:-https://thebulkbuyers.com}" ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  CATALOGUE=scripts/new-arrival-untold node scripts/new-arrival/import.js
