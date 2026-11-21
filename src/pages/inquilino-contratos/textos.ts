import dayjs from "dayjs";
import type { ContratoDelInquilino } from "./types";

const FORMATO_FECHA = "DD/MM/YYYY";

/** Arma la fecha de fin del contrato en DD/MM/YYYY, aclarando si termina por una rescisión. */
export const armarTextoDeFin = (contrato: Pick<ContratoDelInquilino, "fecha_fin" | "rescindido">): string => {
  const fecha = dayjs(contrato.fecha_fin).format(FORMATO_FECHA);

  // Rescindido: termina antes de lo firmado, en la fecha de rescisión.
  if (contrato.rescindido) {
    return `${fecha} (por rescisión)`;
  }

  return fecha;
};

/** Arma el día en que vence el alquiler cada mes y, si los hay, los días de gracia antes de que corra la mora. */
export const armarTextoDeVencimiento = (contrato: ContratoDelInquilino): string => {
  const vencimiento = `Día ${contrato.dia_vencimiento} de cada mes`;

  // Sin días de gracia: la mora corre desde el día siguiente al vencimiento.
  if (contrato.dias_gracia === 0) {
    return vencimiento;
  }

  const unidadDeTiempo = contrato.dias_gracia === 1 ? "día" : "días";
  return `${vencimiento} (${contrato.dias_gracia} ${unidadDeTiempo} de gracia)`;
};

/** Arma la mora del contrato como porcentaje diario con coma decimal ("0,1 % diario"), o "Sin mora" si es 0. */
export const armarTextoDeMora = (moraPctDiario: string): string => {
  const porcentaje = Number(moraPctDiario);

  // Sin mora: el contrato no cobra recargo por atraso.
  if (porcentaje === 0) {
    return "Sin mora";
  }

  return `${String(porcentaje).replace(".", ",")} % diario`;
};

/** Arma a cargo de quién están las expensas, hablándole al inquilino. */
export const armarTextoDeExpensas = (contrato: ContratoDelInquilino): string => {
  // Expensas del inquilino: se le cobran junto con el alquiler.
  if (contrato.expensas_a_cargo_de === "INQUILINO") {
    return "A tu cargo";
  }

  return "A cargo del propietario";
};
