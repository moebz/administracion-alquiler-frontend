import dayjs from "dayjs";
import { formatMonto } from "../../utils/monto";
import type { FilaDeDeuda } from "./types";

/** Texto de la mora de hoy: todavía no está guardada y sigue sumando hasta que se pague. */
export const TEXTO_DE_MORA_DEL_DIA = "Mora al día de hoy: sigue sumando hasta que pagues";

/** Texto del saldo a favor: lo usa el cobro del mismo contrato. */
export const TEXTO_DE_SALDO_A_FAVOR = "se descuenta en tu próximo pago";

/** Arma el texto de lo vencido: el monto y, si hay mora, cuánto de eso es mora. */
export const armarTextoDeVencido = (vencido: string, mora: string): string => {
  // Con mora: aclarar cuánto de lo vencido es mora.
  if (Number(mora) > 0) {
    return `${formatMonto(vencido)} (incluye mora ${formatMonto(mora)})`;
  }

  return formatMonto(vencido);
};

/** Arma el texto del próximo vencimiento: la fecha DD/MM/YYYY, o un guion si no hay nada por vencer. */
export const armarTextoDeProximoVencimiento = (fecha: string | null): string => {
  if (fecha === null) {
    return "—";
  }

  return dayjs(fecha).format("DD/MM/YYYY");
};

/** Arma el período de la fila: MM/YYYY, o un guion si no tiene (una factura abierta). */
export const armarTextoDePeriodo = (periodo: string | null): string => {
  if (periodo === null) {
    return "—";
  }

  return dayjs(`${periodo}-01`).format("MM/YYYY");
};

/** Arma la etiqueta y el color del estado de una fila: vencida (rojo) o por vencer (azul). */
export const armarTextoDeEstado = (fila: FilaDeDeuda): { etiqueta: string; color: string } => {
  // Vencida: ya pasó su fecha, o es mora.
  if (fila.vencido) {
    return { etiqueta: "Vencido", color: "red" };
  }

  return { etiqueta: "Por vencer", color: "blue" };
};

/** Arma el aviso de la mora calculada del día, o null si la fila no es una (la mora guardada es un cargo más). */
export const armarTextoDeMora = (fila: FilaDeDeuda): string | null => {
  // Avisar solo en la mora calculada del día: la guardada por un cobro ya no sube.
  if (fila.mora_del_dia) {
    return TEXTO_DE_MORA_DEL_DIA;
  }

  return null;
};
