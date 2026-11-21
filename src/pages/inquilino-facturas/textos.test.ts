import { describe, expect, it } from "vitest";
import { formatMonto } from "../../utils/monto";
import { armarTextoDePago } from "./textos";
import type { FacturaInquilino } from "./types";

const factura = (cambios: Partial<FacturaInquilino> = {}): FacturaInquilino => ({
  id: 1,
  tipo: "FACTURA",
  numero: "001-002-0000123",
  fecha: "2026-10-20",
  total: "110000.0000",
  estado: "EMITIDO",
  fecha_anulacion: null,
  motivo_anulacion: null,
  factura_asociada: null,
  saldo: "0.0000",
  saldo_a_favor: null,
  ...cambios,
});

describe("armarTextoDePago", () => {
  it("dice pagada en verde si la factura no tiene saldo", () => {
    // Act
    // Armar el texto de una factura emitida con saldo 0.
    const texto = armarTextoDePago(factura({ saldo: "0.0000" }));

    // Assert
    // Verificar la etiqueta y el color de lo pagado.
    expect(texto).toEqual({ etiqueta: "Pagada", color: "green" });
  });

  it("dice cuanto debe en rojo si la factura tiene saldo", () => {
    // Act
    // Armar el texto de una factura emitida con 110.000 de saldo.
    const texto = armarTextoDePago(factura({ saldo: "110000.0000" }));

    // Assert
    // Verificar que muestra el monto que debe.
    expect(texto).toEqual({ etiqueta: `Debe ${formatMonto("110000")}`, color: "red" });
  });

  it("dice el saldo a favor de la nc si le queda", () => {
    // Act
    // Armar el texto de una NC emitida con 55.000 a favor.
    const texto = armarTextoDePago(factura({ tipo: "NOTA_CREDITO", saldo: null, saldo_a_favor: "55000.0000" }));

    // Assert
    // Verificar que muestra el saldo a favor.
    expect(texto).toEqual({ etiqueta: `Saldo a favor ${formatMonto("55000")}`, color: "blue" });
  });

  it("dice usada si la nc no tiene saldo a favor", () => {
    // Act
    // Armar el texto de una NC emitida con saldo a favor 0.
    const texto = armarTextoDePago(factura({ tipo: "NOTA_CREDITO", saldo: null, saldo_a_favor: "0.0000" }));

    // Assert
    // Verificar que dice "Usada" y no un monto en cero.
    expect(texto).toEqual({ etiqueta: "Usada", color: "default" });
  });

  it("no da texto si el documento esta anulado", () => {
    // Act
    // Armar el texto de una factura anulada, que no trae saldo.
    const texto = armarTextoDePago(factura({ estado: "ANULADO", saldo: null }));

    // Assert
    // Verificar que queda vacío: una anulada no debe nada.
    expect(texto).toBeNull();
  });
});
