#!/usr/bin/env bash
# Fails when a file to be published holds an address, a mail or a key.
# PRIVATE_WORDS can name a file outside the repository with one word per line
# (your hosts, apps, domains): those must not appear either.
set -euo pipefail
cd "$(dirname "$0")/.."
files() { git ls-files -z --cached --others --exclude-standard | grep -zvE '^(test/|tools/check-public.sh$)|\.png$'; }
bad=0
look() { if files | xargs -0 grep -nIE "$@"; then bad=1; fi; }
look -e '\b(10|127|169\.254|172\.(1[6-9]|2[0-9]|3[01])|192\.168|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7]))(\.[0-9]{1,3}){2,3}\b' \
     -e '[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}' -e 'BEGIN [A-Z ]*PRIVATE KEY' \
     -e 'custom_plugins/[1-9a-f][0-9a-f]{7}-' -e 'API_KEY=[A-Za-z0-9]{12,}'
if [ -n "${PRIVATE_WORDS:-}" ]; then
  if files | xargs -0 grep -nIiwFf "$PRIVATE_WORDS"; then bad=1; fi
fi
[ "$bad" = 0 ] && echo "nothing private found" || { echo "private data found" >&2; exit 1; }
