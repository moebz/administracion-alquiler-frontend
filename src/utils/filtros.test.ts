import { describe, expect, it } from "vitest";
import type { CrudFilter } from "@refinedev/core";
import { getFilteredId, parseId } from "./filtros";

describe("getFilteredId", () => {
  it("devuelve el id del filtro eq del campo pedido", () => {
    // Arrange
    // Armar los filtros que deja "Ver bloques" desde un edificio, con el id como texto, igual que llega de la URL.
    const filters: CrudFilter[] = [
      { field: "edificio_id", operator: "eq", value: "7" },
      { field: "is_active", operator: "eq", value: true },
    ];

    // Act
    // Obtener el edificio por el que está filtrado el listado.
    const edificioId = getFilteredId(filters, "edificio_id");

    // Assert
    // Verificar que da el id como número, que es lo que espera el select del form.
    expect(edificioId).toBe(7);
  });

  it("devuelve undefined si el listado no esta filtrado por ese campo", () => {
    // Arrange
    // Armar los filtros del listado entrando desde el menú, que solo filtra por activos.
    const filters: CrudFilter[] = [{ field: "is_active", operator: "eq", value: true }];

    // Act
    // Obtener el edificio por el que está filtrado el listado.
    const edificioId = getFilteredId(filters, "edificio_id");

    // Assert
    // Verificar que no hay edificio, así Crear abre con el select vacío.
    expect(edificioId).toBeUndefined();
  });
});

describe("parseId", () => {
  it("convierte un id de la URL a numero", () => {
    // Act
    // Convertir el id tal como llega en la URL.
    const id = parseId("12");

    // Assert
    // Verificar que queda el número.
    expect(id).toBe(12);
  });

  it("descarta valores que no son un id", () => {
    // Act
    // Convertir valores vacíos, no numéricos, decimales y no positivos.
    const ids = [undefined, null, "", "abc", "1.5", "0", "-3"].map(parseId);

    // Assert
    // Verificar que ninguno da un id; si no, el form arrancaría con un edificio inexistente.
    expect(ids).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
  });
});
