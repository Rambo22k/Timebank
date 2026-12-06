#!/bin/sh
set -eu

: "${SUPABASE_URL:?Set SUPABASE_URL to your Supabase API URL}"
: "${SUPABASE_PUBLISHABLE_KEY:?Set SUPABASE_PUBLISHABLE_KEY to your public anon/publishable key}"

case "$SUPABASE_URL" in
  https://*) ;;
  http://localhost*|http://127.0.0.1*|http://host.docker.internal*) ;;
  *) echo "SUPABASE_URL must use HTTPS (HTTP is allowed for local Supabase only)." >&2; exit 1 ;;
esac

case "$SUPABASE_URL" in
  *[!A-Za-z0-9:/._-]*) echo "SUPABASE_URL contains unsupported characters." >&2; exit 1 ;;
esac

case "$SUPABASE_PUBLISHABLE_KEY" in
  *[!A-Za-z0-9._-]*) echo "SUPABASE_PUBLISHABLE_KEY contains unsupported characters." >&2; exit 1 ;;
esac

printf 'window.__TIMEBANK_CONFIG__ = {"supabaseUrl":"%s","supabasePublishableKey":"%s"};\n' \
  "$SUPABASE_URL" "$SUPABASE_PUBLISHABLE_KEY" \
  > /usr/share/nginx/html/assets/runtime-config.js

exec "$@"
