import { describe, expect, it } from "vitest";
import { formatMonto } from "../../utils/monto";
import {
  armarTextoDeEstado,
  armarTextoDeMora,
  armarTextoDePeriodo,
  armarTextoDeProximoVencimiento,
  armarTextoDeVencido,
  TEXTO_DE_MORA_DEL_DIA,
} from "./textos";
import type { FilaDeDeuda } from "./types";

const fila = (cambios: Partial<FilaDeDeuda> = {}): FilaDeDeuda => ({
  tipo: "ALQUILER",
  descripcion: "Alquiler 10/2026",
  periodo: "2026-10",
  fecha_vencimiento: "2026-10-05",
  vencido: true,
  saldo: "3000000.0000",
  numero_factura: null,
  documento_venta_id: null,
  mora_del_dia: false,
  ...cambios,
});

describe("armarTextoDeVencido", () => {
  it("aclara cuanto de lo vencido es mora si hay mora", () => {
    // Arrange
    // Crear un vencido de 3.045.000 de los cuales 45.000 son mora.
    const vencido = "3045000.0000";
    const mora = "45000.0000";

    // Act
    // Armar el texto de lo vencido.
    const texto = armarTextoDeVencido(vencido, mora);

    // Assert
    // Verificar que muestra el total y la mora aparte.
    expect(texto).toBe(`${formatMonto("3045000")} (incluye mora ${formatMonto("45000")})`);
  });

  it("muestra solo el monto si no hay mora", () => {
    // Arrange
    // Crear un vencido de 3.000.000 sin mora.
    const vencido = "3000000.0000";
    const mora = "0.0000";

    // Act
    // Armar el texto de lo vencido.
    const texto = armarTextoDeVencido(vencido, mora);

    // Assert
    // Verificar que no menciona una mora que no existe.
    expect(texto).toBe(formatMonto("3000000"));
  });
});

describe("armarTextoDeProximoVencimiento", () => {
  it("da la fecha en formato DD/MM/YYYY", () => {
    // Act
    // Armar el texto de un vencimiento el 05/11/2026.
    const texto = armarTextoDeProximoVencimiento("2026-11-05");

    // Assert
    // Verificar el formato de fecha del proyecto.
    expect(texto).toBe("05/11/2026");
  });

  it("da un guion si no hay nada por vencer", () => {
    // Act
    // Armar el texto sin próximo vencimiento.
    const texto = armarTextoDeProximoVencimiento(null);

    // Assert
    // Verificar que muestra un guion y no una fecha inventada.
    expect(texto).toBe("—");
  });
});

describe("armarTextoDePeriodo", () => {
  it("da el periodo en formato MM/YYYY", () => {
    // Act
    // Armar el texto del período 2026-10.
    const texto = armarTextoDePeriodo("2026-10");

    // Assert
    // Verificar que invierte año y mes.
    expect(texto).toBe("10/2026");
  });

  it("da un guion si la fila no tiene periodo", () => {
    // Act
    // Armar el texto del período de una factura abierta, que no tiene.
    const texto = armarTextoDePeriodo(null);

    // Assert
    // Verificar que muestra un guion.
    expect(texto).toBe("—");
  });
});

describe("armarTextoDeEstado", () => {
  it("marca en rojo la fila vencida", () => {
    // Act
    // Armar el estado de una fila vencida.
    const estado = armarTextoDeEstado(fila({ vencido: true }));

    // Assert
    // Verificar la etiqueta y el color de lo vencido.
    expect(estado).toEqual({ etiqueta: "Vencido", color: "red" });
  });

  it("marca en azul la fila por vencer", () => {
    // Act
    // Armar el estado de una fila que todavía no venció.
    const estado = armarTextoDeEstado(fila({ vencido: false }));

    // Assert
    // Verificar la etiqueta y el color de lo por vencer.
    expect(estado).toEqual({ etiqueta: "Por vencer", color: "blue" });
  });
});

describe("armarTextoDeMora", () => {
  it("avisa que la mora calculada del dia sigue sumando", () => {
    // Arrange
    // Crear la fila de la mora calculada del día, la que el backend marca con mora_del_dia.
    const mora = fila({ tipo: "MORA", descripcion: "Mora alquiler 10/2026", mora_del_dia: true });

    // Act
    // Armar el aviso de la fila.
    const texto = armarTextoDeMora(mora);

    // Assert
    // Verificar que dice que la mora sigue sumando hasta que pague.
    expect(texto).toBe(TEXTO_DE_MORA_DEL_DIA);
  });

  it("no avisa nada en una fila que no es una mora calculada", () => {
    // Act
    // Armar el aviso de un alquiler, de una factura abierta y de una mora ya guardada por un cobro.
    const alquiler = armarTextoDeMora(fila());
    const factura = armarTextoDeMora(fila({ tipo: null, documento_venta_id: 7, numero_factura: "001-002-0000001" }));
    const moraGuardada = armarTextoDeMora(fila({ tipo: "MORA", descripcion: "Mora alquiler 10/2026", mora_del_dia: false }));

    // Assert
    // Verificar que ninguna lleva el aviso: si la mora guardada lo llevara, le diría al inquilino que sube algo que ya no sube.
    expect(alquiler).toBeNull();
    expect(factura).toBeNull();
    expect(moraGuardada).toBeNull();
  });
});
