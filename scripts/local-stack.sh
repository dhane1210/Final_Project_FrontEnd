#!/usr/bin/env bash
set -euo pipefail

frontend_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
sibling_dir=$(dirname -- "$frontend_dir")
backend_dir=${MINDFUL_BACKEND_DIR:-"$sibling_dir/Final_Project_backend/mindful"}
nlp_dir=${MINDFUL_NLP_DIR:-"$sibling_dir/Mindful-ML/mindful-nlp-service"}
realtime_dir=${MINDFUL_WEBRTC_DIR:-"$sibling_dir/WebRTC"}
project_prefix=${MINDFUL_STACK_PROJECT:-mindful}

if [[ -f "$backend_dir/mindful/Taskfile.yml" ]]; then
  backend_dir="$backend_dir/mindful"
fi

if [[ ! "$project_prefix" =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
  echo 'MINDFUL_STACK_PROJECT must start with a lowercase letter or digit and use only lowercase letters, digits, underscores and hyphens.' >&2
  exit 1
fi

for directory in "$backend_dir" "$nlp_dir" "$realtime_dir"; do
  if [[ ! -f "$directory/Taskfile.yml" ]]; then
    echo "Taskfile.yml missing in $directory. Check the Mindful repository path settings." >&2
    exit 1
  fi
done

run_project() {
  local service=$1 directory=$2 action=$3
  printf '\n%s · %s\n' "$service" "$action"
  if ! MINDFUL_FULL_STACK=1 COMPOSE_PROJECT_NAME="$project_prefix-$service" task --dir "$directory" "$action"; then
    echo "Mindful $service failed during $action." >&2
    return 1
  fi
}

run_in_order() {
  run_project nlp "$nlp_dir" "$1" || return
  run_project backend "$backend_dir" "$1" || return
  run_project realtime "$realtime_dir" "$1" || return
  run_project frontend "$frontend_dir" "$1"
}

stop_stack() {
  local failed=0
  run_project frontend "$frontend_dir" down || failed=1
  run_project realtime "$realtime_dir" down || failed=1
  run_project backend "$backend_dir" down || failed=1
  run_project nlp "$nlp_dir" down || failed=1
  return "$failed"
}

check_startup() {
  local port
  if ! command -v python3 >/dev/null; then
    echo 'Python 3 is required to validate the local stack configuration.' >&2
    return 1
  fi
  if ! docker info >/dev/null 2>&1; then
    echo 'Docker is unavailable. Check that Docker is running and accessible.' >&2
    return 1
  fi
  if ! docker compose version >/dev/null 2>&1; then
    echo 'Docker Compose v2 is required to start the local stack.' >&2
    return 1
  fi

  # Read effective settings without sending rendered Compose configuration to the terminal.
  port=$(python3 - "$frontend_dir" "$backend_dir/.." "$nlp_dir" <<'PY'
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import sys


def compose(directory, project, *options):
    result = subprocess.run(
        ["docker", "compose", "-f", "compose.yaml", *options, "config", "--format", "json"],
        cwd=directory,
        capture_output=True,
        text=True,
    )
    if result.returncode:
        raise SystemExit(f"{project} Compose configuration is invalid. Check the README and local environment settings.")
    return json.loads(result.stdout)["services"]


frontend_dir, backend_dir, nlp_dir = map(Path, sys.argv[1:])
backend = compose(backend_dir, "Spring Boot", "-f", "compose.full-stack.yaml",
                  "--profile", "backend", "--profile", "redis")["backend"]["environment"]
if not re.fullmatch(r"[0-9a-fA-F]{64}", backend.get("JWT_SECRET") or ""):
    raise SystemExit("Spring Boot requires JWT_SECRET to contain 64 hexadecimal characters.")
if not (backend.get("NLP_SERVICE_ALLOWED_PREDICTIONS") or "").strip():
    raise SystemExit("Spring Boot requires NLP_SERVICE_ALLOWED_PREDICTIONS. Copy the exact labels from the NLP README.")

nlp = compose(nlp_dir, "MentalBERT", "-f", "compose.full-stack.yaml")["nlp"]
snapshot = Path(nlp["environment"]["MINDFUL_MODEL_DIR"])
cache = next(
    mount for mount in nlp["volumes"]
    if mount["type"] == "bind" and Path(mount["target"]) in snapshot.parents
)
host_snapshot = Path(cache["source"]) / snapshot.relative_to(cache["target"])
artifacts = runpy.run_path(str(nlp_dir.resolve() / "model.py"))["MODEL_FILES"]
if any(not (host_snapshot / name).is_file() or not os.access(host_snapshot / name, os.R_OK)
       for name in artifacts):
    raise SystemExit("The pinned MentalBERT snapshot is incomplete or unreadable. Check MINDFUL_HF_MODEL_CACHE and the cache symlinks.")

ports = compose(frontend_dir, "Frontend")["frontend"]["ports"]
port = str(next(binding["published"] for binding in ports if binding["target"] == 80))
if not port.isdecimal() or not 1 <= int(port) <= 65535:
    raise SystemExit("The frontend requires a valid MINDFUL_WEB_PORT.")
print(port)
PY
  ) || return 1

  if ! docker network inspect mindful-network >/dev/null 2>&1; then
    docker network create mindful-network >/dev/null || return 1
  fi

  # The internal DNS aliases belong to one active full stack at a time.
  local running service project expected
  running=$(docker ps --filter network=mindful-network \
    --format '{{.Label "com.docker.compose.service"}} {{.Label "com.docker.compose.project"}}') || return 1
  while read -r service project; do
    case "$service" in
      nlp|backend) expected=$service ;;
      chat|signaling) expected=realtime ;;
      *) continue ;;
    esac
    if [[ "$project" != "$project_prefix-$expected" ]]; then
      echo "Stop the existing $service Compose service before starting this Mindful stack." >&2
      return 1
    fi
  done <<< "$running"

  export MINDFUL_BROWSER_ORIGIN="http://localhost:$port"
}

start_stack() {
  run_in_order up || return 1
  printf '\nMindful is ready at %s\n' "$MINDFUL_BROWSER_ORIGIN"
}

case "${1:-}" in
  up)
    check_startup
    start_stack
    ;;
  down) stop_stack ;;
  restart)
    check_startup
    stop_stack
    start_stack
    ;;
  build|status|logs|test) run_in_order "$1" ;;
  *) echo 'Expected up, down, restart, build, status, logs or test.' >&2; exit 2 ;;
esac
