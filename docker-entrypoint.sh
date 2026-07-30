#!/bin/sh
set -eu

CONFIG_FILE=/usr/share/nginx/html/config.js

js_string() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

cat > "$CONFIG_FILE" <<EOF
window.__APP_CONFIG__ = {
  VITE_API_URL: "$(js_string "${VITE_API_URL:-}")",
  VITE_CDC_CONNECT_URL: "$(js_string "${VITE_CDC_CONNECT_URL:-}")",
  VITE_APP_ENV: "$(js_string "${VITE_APP_ENV:-production}")"
};
EOF

exec nginx -g "daemon off;"
