import { expect, test, type APIRequestContext, type Page, type Response } from "@playwright/test";
import { loginAsAdminApi, SEED_ADMIN_EMAIL, SEED_PASSWORD } from "./support/api";
import { loginViaUi } from "./support/flows";

// Cantidad de bancos que crea el test: con más de 10 activos el listado tiene sí o sí una segunda página.
const BANCOS_A_CREAR = 12;

type ApiBanco = { id: number; nombre: string; is_active: boolean };

/** Devuelve si la respuesta es un GET al listado de bancos (no a un banco puntual ni al preflight de CORS). */
const isBancosListResponse = (response: Response): boolean => {
  const url = new URL(response.url());
  return response.request().method() === "GET" && url.pathname.endsWith("/api/bancos");
};

/** Espera el GET al listado de bancos que cumpla la condición sobre sus query params. */
const waitForBancosList = (page: Page, matchesParams: (params: URLSearchParams) => boolean) =>
  page.waitForResponse(
    (response) => isBancosListResponse(response) && matchesParams(new URL(response.url()).searchParams),
  );

test.describe("Paginacion del lado del servidor en bancos", () => {
  // Correr los tests en un solo worker: el `beforeAll` crea los bancos una vez y todos cuentan sobre el mismo total.
  test.describe.configure({ mode: "default" });

  let admin: APIRequestContext;
  let bancosCreados: ApiBanco[] = [];
  let totalActivos = 0;

  test.beforeAll(async () => {
    admin = await loginAsAdminApi();

    // Crear bancos con nombre único por corrida para pasar de 10 activos.
    const corrida = Date.now();
    for (let numero = 1; numero <= BANCOS_A_CREAR; numero++) {
      const response = await admin.post("bancos", {
        data: { nombre: `E2E paginacion ${corrida} ${String(numero).padStart(2, "0")}` },
      });
      expect(response.ok()).toBe(true);
      bancosCreados.push((await response.json()) as ApiBanco);
    }

    // Obtener el total real de activos pidiendo la lista entera, sin _start/_end.
    const activos = await admin.get("bancos", { params: { is_active: 1 } });
    totalActivos = ((await activos.json()) as ApiBanco[]).length;
  });

  test.afterAll(async () => {
    // Desactivar los bancos creados (no hay baja física) para que no aparezcan en los selects.
    for (const banco of bancosCreados) {
      await admin.patch(`bancos/${banco.id}/deactivate`);
    }
    bancosCreados = [];
    await admin.dispose();
  });

  test("el listado pide de a 10 y pasa a la segunda pagina con el total del servidor", async ({ page }) => {
    // Arrange
    // Loguear al admin por la UI, igual que una persona real.
    await loginViaUi(page, SEED_ADMIN_EMAIL, SEED_PASSWORD);
    await expect(page).toHaveURL(/\/administrador\/home/);

    // Act
    // Abrir el listado y quedarse con el pedido de la primera página.
    const primeraPagina = waitForBancosList(page, (params) => params.get("_start") === "0");
    await page.goto("/administrador/bancos");
    const respuestaPrimera = await primeraPagina;

    // Assert
    // Verificar que el backend devolvió solo 10 filas y el total de activos en el header.
    expect(new URL(respuestaPrimera.url()).searchParams.get("_end")).toBe("10");
    expect((await respuestaPrimera.json()) as ApiBanco[]).toHaveLength(10);
    expect(respuestaPrimera.headers()["x-total-count"]).toBe(String(totalActivos));
    // Verificar que la tabla muestra 10 filas; si el navegador no pudiera leer X-Total-Count (CORS), no habría página 2.
    await expect(page.locator(".ant-table-tbody tr.ant-table-row")).toHaveCount(10);
    const botonPagina2 = page.locator(".ant-pagination-item-2");
    await expect(botonPagina2).toBeVisible();

    // Act
    // Pasar a la página 2 y quedarse con ese pedido.
    const segundaPagina = waitForBancosList(page, (params) => params.get("_start") === "10");
    await botonPagina2.click();
    const respuestaSegunda = await segundaPagina;

    // Assert
    // Verificar que se pidió el tramo 10-20 y que la tabla muestra lo que vino del servidor.
    expect(new URL(respuestaSegunda.url()).searchParams.get("_end")).toBe("20");
    const filasSegunda = Math.min(10, totalActivos - 10);
    expect((await respuestaSegunda.json()) as ApiBanco[]).toHaveLength(filasSegunda);
    await expect(page.locator(".ant-table-tbody tr.ant-table-row")).toHaveCount(filasSegunda);
  });

  test("el select de bancos del alta de fondo pide la lista entera", async ({ page }) => {
    // Arrange
    // Loguear al admin por la UI.
    await loginViaUi(page, SEED_ADMIN_EMAIL, SEED_PASSWORD);
    await expect(page).toHaveURL(/\/administrador\/home/);

    // Act
    // Abrir el alta de fondo, que carga el select de bancos al montarse.
    const pedidoSelect = waitForBancosList(page, () => true);
    await page.goto("/administrador/fondos/create");
    const respuesta = await pedidoSelect;

    // Assert
    // Verificar que el select no manda _start/_end y recibe todos los activos; si no, vería solo 10.
    const params = new URL(respuesta.url()).searchParams;
    expect(params.has("_start")).toBe(false);
    expect(params.has("_end")).toBe(false);
    expect((await respuesta.json()) as ApiBanco[]).toHaveLength(totalActivos);
  });

  test("el select de bancos de las cuentas bancarias de una persona pide la lista entera", async ({ page }) => {
    // Arrange
    // Obtener cualquier persona: el detalle de todas muestra la sección de cuentas bancarias.
    const personas = await admin.get("personas", { params: { limit: 1 } });
    const [persona] = (await personas.json()) as { id: number }[];
    // Loguear al admin por la UI.
    await loginViaUi(page, SEED_ADMIN_EMAIL, SEED_PASSWORD);
    await expect(page).toHaveURL(/\/administrador\/home/);

    // Act
    // Abrir el detalle de la persona, que carga el select de bancos de sus cuentas bancarias.
    const pedidoSelect = waitForBancosList(page, () => true);
    await page.goto(`/administrador/personas/show/${persona.id}`);
    const respuesta = await pedidoSelect;

    // Assert
    // Verificar que el select no manda _start/_end y recibe todos los activos; si no, vería solo 10.
    const params = new URL(respuesta.url()).searchParams;
    expect(params.has("_start")).toBe(false);
    expect(params.has("_end")).toBe(false);
    expect((await respuesta.json()) as ApiBanco[]).toHaveLength(totalActivos);
  });
});
