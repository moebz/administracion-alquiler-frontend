import type { ContratoAlquilerEstado, ExpensasACargo } from "../contratos-alquiler/types";

// Lo que devuelve GET /inquilino/contratos (Inquilino\ContratoController): un contrato no anulado del inquilino.
export type ContratoDelInquilino = {
  id: number;
  unidad: string;
  /** Nunca ANULADO: los anulados no se muestran. */
  estado: Exclude<ContratoAlquilerEstado, "ANULADO">;
  /** YYYY-MM-DD */
  fecha_inicio: string;
  /** YYYY-MM-DD; la de rescisión si la tiene, si no la de fin. */
  fecha_fin: string;
  rescindido: boolean;
  /** El alquiler de hoy; el inicial si no empezó, el último si ya terminó. */
  monto_alquiler: string | null;
  dia_vencimiento: number;
  dias_gracia: number;
  /** Porcentaje diario, con 4 decimales ("0.1000" = 0,1 % por día). */
  mora_pct_diario: string;
  expensas_a_cargo_de: ExpensasACargo;
};
