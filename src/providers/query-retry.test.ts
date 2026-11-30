import { describe, expect, it } from "vitest";
import { MAX_QUERY_RETRIES, shouldRetryQuery } from "./query-retry";

describe("shouldRetryQuery", () => {
  it("no reintenta un 404 para mostrar enseguida que no se encontro el registro", () => {
    // Arrange
    // Armar el error que deja el data provider cuando el backend responde 404.
    const error = { message: "No se encontró el registro.", statusCode: 404 };

    // Act
    // Preguntar si se reintenta después del primer fallo.
    const reintenta = shouldRetryQuery(0, error);

    // Assert
    // Verificar que no se reintenta; si no, el aviso tardaría varios segundos en aparecer.
    expect(reintenta).toBe(false);
  });

  it("no reintenta ningun error 4xx", () => {
    // Arrange
    // Armar errores en los dos bordes del rango 4xx y uno de permisos.
    const errores = [400, 403, 499].map((statusCode) => ({ message: "", statusCode }));

    // Act
    // Preguntar si se reintenta cada uno después del primer fallo.
    const resultados = errores.map((error) => shouldRetryQuery(0, error));

    // Assert
    // Verificar que ninguno se reintenta, porque la respuesta del servidor no va a cambiar.
    expect(resultados).toEqual([false, false, false]);
  });

  it("reintenta un 5xx hasta el maximo de intentos", () => {
    // Arrange
    // Armar un error del servidor, que puede ser pasajero.
    const error = { message: "Ocurrió un error inesperado.", statusCode: 500 };

    // Act
    // Preguntar si se reintenta justo antes y justo al llegar al máximo.
    const antesDelMaximo = shouldRetryQuery(MAX_QUERY_RETRIES - 1, error);
    const alLlegarAlMaximo = shouldRetryQuery(MAX_QUERY_RETRIES, error);

    // Assert
    // Verificar que se reintenta mientras queden intentos y se corta al agotarlos.
    expect(antesDelMaximo).toBe(true);
    expect(alLlegarAlMaximo).toBe(false);
  });

  it("reintenta un error sin codigo de estado, como una falla de conexion", () => {
    // Arrange
    // Armar un error de red, que no trae código de estado HTTP.
    const error = new TypeError("Failed to fetch");

    // Act
    // Preguntar si se reintenta después del primer fallo.
    const reintenta = shouldRetryQuery(0, error);

    // Assert
    // Verificar que se reintenta, porque la conexión puede volver.
    expect(reintenta).toBe(true);
  });
});
