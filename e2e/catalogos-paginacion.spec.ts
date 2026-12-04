import { expect, test, type APIRequestContext } from "@playwright/test";
import { loginAsAdminApi, SEED_ADMIN_EMAIL, SEED_PASSWORD } from "./support/api";
import { loginViaUi } from "./support/flows";

// Catálogos que paginan en el servidor (ver ARQUITECTURA.md, "Listados y paginación"); bancos tiene su propio spec.
const CATALOGOS = [
  "ciudades",
  "comodidades",
  "rubros",
  "tipos-identificacion",
  "tipos-relacion",
  "medios-pago",
  "conceptos",
  "establecimientos",
  "puntos-expedicion",
  "timbrados",
  "edificios",
  "bloques",
  "proveedores",
];

test.describe("Paginacion del lado del servidor en los catalogos", () => {
  let admin: APIRequestContext;

  test.beforeAll(async () => {
    admin = await loginAsAdminApi();
  });

  test.afterAll(async () => {
    await admin.dispose();
  });

  for (const recurso of CATALOGOS) {
    test(`el listado de ${recurso} pide la primera pagina de 10 y recibe el total`, async ({ page }) => {
      // Arrange
      // Loguear al admin por la UI, igual que una persona real.
      await loginViaUi(page, SEED_ADMIN_EMAIL, SEED_PASSWORD);
      await expect(page).toHaveURL(/\/administrador\/home/);

      // Act
      // Abrir el listado y quedarse con el GET de su primera página.
      const primeraPagina = page.waitForResponse((response) => {
        const url = new URL(response.url());
        return (
          response.request().method() === "GET" &&
          url.pathname.endsWith(`/api/${recurso}`) &&
          url.searchParams.get("_start") === "0"
        );
      });
      await page.goto(`/administrador/${recurso}`);
      const respuesta = await primeraPagina;

      // Assert
      // Verificar que se pidieron 10 filas y que el servidor no devolvió más que eso.
      const params = new URL(respuesta.url()).searchParams;
      expect(respuesta.status()).toBe(200);
      expect(params.get("_end")).toBe("10");
      const filas = (await respuesta.json()) as unknown[];
      expect(filas.length).toBeLessThanOrEqual(10);
      // Verificar que el total del header es el de la lista entera con los mismos filtros (si no, la tabla calcularía mal las páginas).
      params.delete("_start");
      params.delete("_end");
      const listaEntera = await admin.get(`${recurso}?${params.toString()}`);
      const total = ((await listaEntera.json()) as unknown[]).length;
      expect(respuesta.headers()["x-total-count"]).toBe(String(total));
      // Verificar que la tabla muestra exactamente las filas de la página.
      await expect(page.locator(".ant-table-tbody tr.ant-table-row")).toHaveCount(filas.length);
    });
  }
});
