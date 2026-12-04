import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dataProvider } from "./data";

// Simula el fetch global (ky lo usa) y devuelve las URLs pedidas.
const stubFetch = (total: string | null) => {
  const fetchMock = vi.fn(async () => {
    const headers: Record<string, string> = total === null ? {} : { "x-total-count": total };
    return new Response(JSON.stringify([{ id: 1 }]), { status: 200, headers });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

// Devuelve la URL de la primera llamada al fetch simulado.
const getRequestedUrl = (fetchMock: ReturnType<typeof stubFetch>): URL => {
  const request = (fetchMock.mock.calls as unknown as Request[][])[0][0];
  return new URL(request.url);
};

describe("dataProvider.getList", () => {
  beforeEach(() => {
    // Simular un localStorage vacío (el entorno de test es node).
    vi.stubGlobal("localStorage", { getItem: () => null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("con mode server manda _start y _end de la pagina pedida y toma el total del header", async () => {
    // Arrange
    // Simular un backend que pagina y responde con 25 registros en total.
    const fetchMock = stubFetch("25");

    // Act
    // Pedir la página 3 con 10 por página, en modo servidor.
    const result = await dataProvider.getList({
      resource: "bancos",
      pagination: { mode: "server", currentPage: 3, pageSize: 10 },
    });

    // Assert
    // Verificar el rango pedido (20 a 30) y el total leído de x-total-count.
    const url = getRequestedUrl(fetchMock);
    expect(url.searchParams.get("_start")).toBe("20");
    expect(url.searchParams.get("_end")).toBe("30");
    expect(result.total).toBe(25);
  });

  it("con mode off no manda _start ni _end para que el backend devuelva todo", async () => {
    // Arrange
    // Simular un backend que, sin _start/_end, devuelve todo y no manda el header de total.
    const fetchMock = stubFetch(null);

    // Act
    // Pedir la lista sin paginación y con un filtro, para ver que los demás parámetros siguen.
    await dataProvider.getList({
      resource: "bancos",
      pagination: { mode: "off" },
      filters: [{ field: "is_active", operator: "eq", value: true }],
    });

    // Assert
    // Verificar que no viaja la paginación (si no, un select vería solo 10 filas) y que el filtro se mantiene.
    const url = getRequestedUrl(fetchMock);
    expect(url.searchParams.has("_start")).toBe(false);
    expect(url.searchParams.has("_end")).toBe(false);
    expect(url.searchParams.get("is_active")).toBe("true");
  });

  it("con mode client tampoco manda _start ni _end", async () => {
    // Arrange
    // Simular un backend que devuelve todo.
    const fetchMock = stubFetch(null);

    // Act
    // Pedir la lista en modo cliente, donde la tabla pagina en el navegador.
    await dataProvider.getList({ resource: "bancos", pagination: { mode: "client" } });

    // Assert
    // Verificar que el navegador recibe todo y no un solo tramo.
    const url = getRequestedUrl(fetchMock);
    expect(url.searchParams.has("_start")).toBe(false);
    expect(url.searchParams.has("_end")).toBe(false);
  });
});
