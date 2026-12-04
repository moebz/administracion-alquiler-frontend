# E2E (Playwright)

Tests de punta a punta contra la app real (frontend + backend + DB) — no
contra mocks.

## Requisitos antes de correr

1. **La app tiene que estar corriendo** — Playwright no la levanta (ver
   comentario en `playwright.config.ts`): ni `docker compose up` ni el setup
   nativo se arrancan solos. Levantala vos primero, como siempre.
2. **Mail al log, no a Gmail** — los tests que pasan por invitación o
   recuperación de contraseña (`set-password.spec.ts`, parte de
   `login.spec.ts`) leen el link de `backend/storage/logs/laravel.log`
   (`e2e/support/mail-log.ts`). En desarrollo el backend manda los mails por
   SMTP de Gmail, así que `npm run test:e2e` (`e2e/correr-e2e.sh`) recrea el
   backend con `MAIL_MAILER=log` (override `e2e/docker-compose.e2e.yml`, sin
   tocar `backend/.env`), corre Playwright y al terminar, o si se corta,
   lo recrea con su configuración normal. `npx playwright test` a secas no
   hace ese cambio: con SMTP esos tests fallan y salen mails de verdad.
3. **El `RoleSeeder` tiene que estar corrido** (`administrador@inmova.test`,
   `propietario@inmova.test`, etc.) — los tests lo asumen para loguearse como
   admin y armar datos de prueba vía API (`e2e/support/api.ts`).

## Variables de entorno (todas opcionales, con default)

| Variable | Default | Para qué |
|---|---|---|
| `PLAYWRIGHT_BASE_URL` | `http://app.inmova.test:25173` | Frontend (dev en Docker, ver ARQUITECTURA.md) |
| `PLAYWRIGHT_API_URL` | `http://api.inmova.test:2090/api` | Backend, para el setup vía API |
| `SEED_PASSWORD` | `password` | Password de las cuentas seedeadas — pisalo si tu `backend/.env` tiene un `DEFAULT_SEED_PASSWORD` custom (ej. `SEED_PASSWORD=$(grep DEFAULT_SEED_PASSWORD ../backend/.env \| cut -d= -f2) npm run test:e2e`) |
| `PLAYWRIGHT_BACKEND_LOG_PATH` | `../backend/storage/logs/laravel.log` (relativo al repo) | Si el log del backend vive en otro lado (ej. corriendo en otra máquina/VM) |

Si corrés contra el setup nativo (Apache, no Docker) en vez del de Docker,
pisá `PLAYWRIGHT_BASE_URL`/`PLAYWRIGHT_API_URL` con esos puertos.

## Correr

```bash
npm run test:e2e            # headless, una corrida, con el mail al log (acepta args de playwright: npm run test:e2e -- e2e/login.spec.ts)
npx playwright test --ui    # modo interactivo, mejor para debuggear un fallo
npx playwright show-report  # ver el último reporte HTML
```

## Qué cubre

- `login.spec.ts`: login correcto, password incorrecta, cuenta nunca
  activada, cuenta desactivada — los 4 casos de `AuthController::login`.
- `user-management.spec.ts`: guard de sección (`SectionRoute`), alta de
  usuario vía UI, activar/desactivar desde el listado.
- `set-password.spec.ts`: invitación completa (admin crea → usuario activa →
  login), recuperación self-service ("olvidé mi contraseña"), link inválido.
- `bancos-paginacion.spec.ts`: listado de bancos paginado en el servidor
  (página 1 y 2 con el total del header) y selects de bancos que piden la
  lista entera. Crea bancos de prueba y al final los desactiva.
- `catalogos-paginacion.spec.ts`: el resto de los catálogos paginados piden
  la primera página de 10 y reciben el total en `X-Total-Count`. No crea datos.

Lo que **no** cubre a propósito: reenvío de invitación (cubierto ya por unit
tests + los otros dos flujos que pasan por el mismo mecanismo), y no hay
tests de UI para los mensajes de validación de Ant Design (ya cubiertos
indirectamente por los casos de arriba).
