import { describe, expect, it } from "vitest";
import { getMotivoCobroDeshabilitado } from "./motivo-cobro";

describe("getMotivoCobroDeshabilitado", () => {
  it("explica que el total supera el maximo con el maximo formateado", () => {
    // Act
    // Pedir el motivo con un total mayor al máximo.
    const motivo = getMotivoCobroDeshabilitado(150000, 100000, false);

    // Assert
    // Verificar que el texto menciona el máximo, si no la persona no sabe cuánto puede cobrar.
    expect(motivo).toContain("El total supera lo que el contrato tiene para cobrar (");
    expect(motivo).toContain("100");
  });

  it("pide un monto mayor a 0 si el total es 0", () => {
    // Act
    // Pedir el motivo con total 0 y algo pendiente.
    const motivo = getMotivoCobroDeshabilitado(0, 100000, false);

    // Assert
    // Verificar el texto exacto del motivo.
    expect(motivo).toBe("Ingresá un monto mayor a 0");
  });

  it("no inventa motivo mientras carga", () => {
    // Act
    // Pedir el motivo con total 0 pero la vista previa todavía cargando.
    const motivo = getMotivoCobroDeshabilitado(0, 100000, true);

    // Assert
    // Verificar que no hay motivo, si no se mostraría uno falso antes de tener datos.
    expect(motivo).toBeUndefined();
  });

  it("no inventa motivo si no hay nada pendiente para cobrar", () => {
    // Act
    // Pedir el motivo con máximo 0 (sin datos).
    const motivo = getMotivoCobroDeshabilitado(0, 0, false);

    // Assert
    // Verificar que no hay motivo.
    expect(motivo).toBeUndefined();
  });

  it("no da motivo si el total es valido", () => {
    // Act
    // Pedir el motivo con un total dentro del máximo.
    const motivo = getMotivoCobroDeshabilitado(50000, 100000, false);

    // Assert
    // Verificar que no hay motivo, el botón está habilitado.
    expect(motivo).toBeUndefined();
  });
});
