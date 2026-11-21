import type { ContratoAlquilerEstado, ExpensasACargo } from "../contratos-alquiler/types";

// Lo que devuelve GET /propietario/contratos (Propietario\ContratoController): un contrato no anulado de una unidad del propietario.
export type ContratoDelPropietario = {
  id: number;
  unidad: string;
  inquilino: string;
  /** Nunca ANULADO: los anulados no se muestran. */
  estado: Exclude<ContratoAlquilerEstado, "ANULADO">;
  /** YYYY-MM-DD */
  fecha_inicio: string;
  /** YYYY-MM-DD; la de rescisión si la tiene, si no la de fin. */
  fecha_fin: string;
  rescindido: boolean;
  /** El alquiler de hoy; el inicial si no empezó, el último si ya terminó. */
  monto_alquiler: string | null;
  expensas_a_cargo_de: ExpensasACargo;
};
