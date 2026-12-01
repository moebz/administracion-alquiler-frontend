import type { CrudFilter } from "@refinedev/core";

/**
 * Devuelve el id por el que está filtrado un listado en `field` (filtro "eq"),
 * o undefined si no hay un filtro así o su valor no es un id válido.
 */
export const getFilteredId = (filters: CrudFilter[], field: string): number | undefined => {
  const filter = filters.find((item) => "field" in item && item.field === field && item.operator === "eq");
  return parseId(filter?.value);
};

/**
 * Devuelve el valor como id numérico (ej. "5" de la URL da 5), o undefined si
 * no es un entero positivo.
 */
export const parseId = (value: unknown): number | undefined => {
  const id = Number(value);

  // Descartar lo vacío y lo que no es un entero positivo.
  if (value === undefined || value === null || value === "" || !Number.isInteger(id) || id <= 0) {
    return undefined;
  }

  return id;
};
