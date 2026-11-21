import { formatMonto } from "../../utils/monto";
import type { FacturaInquilino } from "./types";

/**
 * Arma el texto de la columna "Pago": "Pagada" o "Debe X" en una factura emitida, "Saldo a favor X" o "Usada" en una NC
 * emitida, y null en una anulada (no tiene saldo).
 */
export const armarTextoDePago = (factura: FacturaInquilino): { etiqueta: string; color: string } | null => {
  // Factura emitida: pagada si no debe nada, si no cuánto debe.
  if (factura.saldo !== null) {
    if (Number(factura.saldo) > 0) {
      return { etiqueta: `Debe ${formatMonto(factura.saldo)}`, color: "red" };
    }

    return { etiqueta: "Pagada", color: "green" };
  }

  // NC emitida: cuánto le queda a favor, o usada si no queda nada.
  if (factura.saldo_a_favor !== null) {
    if (Number(factura.saldo_a_favor) > 0) {
      return { etiqueta: `Saldo a favor ${formatMonto(factura.saldo_a_favor)}`, color: "blue" };
    }

    return { etiqueta: "Usada", color: "default" };
  }

  // Anulada: sin saldo que mostrar.
  return null;
};
