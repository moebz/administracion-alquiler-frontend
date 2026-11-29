import { formatMonto } from "../../utils/monto";

/**
 * Devuelve por qué el botón Cobrar no se puede usar, o undefined si el motivo no es el total
 * (cargando, sin datos) o si el total es válido.
 */
export const getMotivoCobroDeshabilitado = (totalACobrar: number, maximo: number, cargando: boolean): string | undefined => {
  // No dar motivo mientras carga: todavía no hay un total que explicar.
  if (cargando) {
    return undefined;
  }

  // No dar motivo si no hay nada pendiente: ese caso ya lo avisa el modal.
  if (maximo <= 0) {
    return undefined;
  }

  // Avisar que el total supera lo que el contrato tiene para cobrar.
  if (totalACobrar > maximo) {
    return `El total supera lo que el contrato tiene para cobrar (${formatMonto(maximo)})`;
  }

  // Pedir un monto si el total quedó en 0.
  if (totalACobrar <= 0) {
    return "Ingresá un monto mayor a 0";
  }

  return undefined;
};
