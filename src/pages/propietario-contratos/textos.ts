import type { ContratoDelPropietario } from "./types";

/** Arma a cargo de quién están las expensas, hablándole al propietario. */
export const armarTextoDeExpensas = (contrato: Pick<ContratoDelPropietario, "expensas_a_cargo_de">): string => {
  // Expensas del propietario: las paga él.
  if (contrato.expensas_a_cargo_de === "PROPIETARIO") {
    return "A tu cargo";
  }

  return "A cargo del inquilino";
};
