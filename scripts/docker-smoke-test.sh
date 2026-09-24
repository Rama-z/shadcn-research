#!/bin/sh
set -eu

container_name="admin-dashboard-smoke-$$"
project_dir=$(pwd)

cleanup() {
  docker rm -f "$container_name" >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

yarn build
docker run --detach --name "$container_name" --publish 127.0.0.1::80 \
  --volume "$project_dir/dist:/usr/share/nginx/html:ro" \
  --volume "$project_dir/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  nginx:alpine >/dev/null

port_binding=$(docker port "$container_name" 80/tcp)
host_port=${port_binding##*:}
base_url="http://127.0.0.1:$host_port"

assert_status() {
  request_path=$1
  expected_status=$2
  actual_status=$(curl --retry 10 --retry-all-errors --retry-delay 0 \
    --silent --show-error --output /dev/null --write-out '%{http_code}' \
    "$base_url$request_path")

  if [ "$actual_status" != "$expected_status" ]; then
    printf 'FAIL %s: expected %s, got %s\n' "$request_path" "$expected_status" "$actual_status" >&2
    docker logs "$container_name" >&2
    exit 1
  fi

  printf 'PASS %s: %s\n' "$request_path" "$actual_status"
}

assert_spa_shell() {
  request_path=$1

  if ! curl --retry 10 --retry-all-errors --retry-delay 0 \
    --silent --show-error "$base_url$request_path" | grep -q '<div id="root"></div>'; then
    printf 'FAIL %s: response is not the SPA shell\n' "$request_path" >&2
    exit 1
  fi

  printf 'PASS %s: SPA shell\n' "$request_path"
}

assert_status / 200
assert_status /dashboard 200
assert_status /vite.svg 200
assert_status /assets/ 200
assert_status /background/ 200
assert_spa_shell /assets/
assert_spa_shell /background/
