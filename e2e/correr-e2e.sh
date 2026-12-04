#!/usr/bin/env bash
# Corre el e2e de Playwright con el mail del backend yendo al log en vez de a
# Gmail (sin tocar backend/.env), y al terminar deja el backend como estaba.
# Asume que los contenedores ya están levantados. Los argumentos se pasan
# tal cual a `playwright test` (ej. un spec puntual).
set -euo pipefail

FRONTEND_DIR="$(cd "$(dirname "$0")/.." && pwd)"
RAIZ="$(cd "$FRONTEND_DIR/.." && pwd)"
API_UP_URL="${PLAYWRIGHT_API_URL:-http://api.inmova.test:2090/api/}"
API_UP_URL="${API_UP_URL%/api/}/up"

compose() {
  docker compose --project-directory "$RAIZ" -f "$RAIZ/docker-compose.yml" "$@"
}

# Esperar a que el backend responda después de recrearlo (hasta 60 s).
esperar_backend() {
  for _ in $(seq 1 60); do
    if curl -sf -o /dev/null "$API_UP_URL"; then
      return 0
    fi
    sleep 1
  done
  echo "El backend no respondió en $API_UP_URL después de 60 s." >&2
  return 1
}

# Recrear el backend con su configuración normal (mail por SMTP), pase lo que pase con los tests.
restaurar_backend() {
  echo "Restaurando el backend con su configuración normal..."
  compose up -d --no-deps --force-recreate backend >/dev/null
  esperar_backend || true
}

# Recrear el backend con el mail al log y restaurarlo al salir (también si se corta con Ctrl+C).
trap restaurar_backend EXIT
echo "Recreando el backend con MAIL_MAILER=log..."
compose -f "$FRONTEND_DIR/e2e/docker-compose.e2e.yml" up -d --no-deps --force-recreate backend >/dev/null
esperar_backend

# Correr Playwright desde el frontend con los argumentos recibidos.
cd "$FRONTEND_DIR"
npx playwright test "$@"
