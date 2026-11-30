/** Cantidad máxima de reintentos de una consulta que falló por la red o el servidor. */
export const MAX_QUERY_RETRIES = 3;

/**
 * Decide si React Query vuelve a pedir una consulta que falló. Un error 4xx
 * (ej. 404 "No se encontró el registro.", 403) no se reintenta: la respuesta
 * va a ser la misma, y reintentar solo demora varios segundos el aviso al
 * usuario, que mientras tanto ve la pantalla vacía. Los demás errores (5xx,
 * sin conexión) se reintentan hasta `MAX_QUERY_RETRIES` veces.
 */
export const shouldRetryQuery = (failureCount: number, error: unknown): boolean => {
  const statusCode = (error as { statusCode?: unknown } | null)?.statusCode;

  // No reintentar un error del cliente: el servidor ya dio su respuesta final.
  if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500) {
    return false;
  }

  // Reintentar el resto mientras no se agoten los intentos.
  return failureCount < MAX_QUERY_RETRIES;
};
