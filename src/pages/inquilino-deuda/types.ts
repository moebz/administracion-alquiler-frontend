export type FilaDeDeudaTipo = "ALQUILER" | "AJUSTE" | "MORA" | "EXPENSA" | "OTRO";

/** Una fila de lo que debe el inquilino en un contrato: un cargo, la mora del día o una factura abierta. */
export type FilaDeDeuda = {
  /** Null en una fila que es una factura abierta. */
  tipo: FilaDeDeudaTipo | null;
  descripcion: string;
  /** YYYY-MM; null en una factura abierta. */
  periodo: string | null;
  /** YYYY-MM-DD */
  fecha_vencimiento: string;
  vencido: boolean;
  saldo: string;
  /** Número impreso de la factura, solo en una fila que es una factura abierta. */
  numero_factura: string | null;
  /** Id de la factura, para bajar su PDF; solo en una fila que es una factura abierta. */
  documento_venta_id: number | null;
  /** True solo en la mora calculada del día, que sigue sumando; la mora ya guardada por un cobro no sube. */
  mora_del_dia: boolean;
};

/** Un bloque de "Mi deuda": lo que debe hoy el inquilino en un contrato. */
export type DeudaDeContrato = {
  contrato_id: number;
  unidad: string;
  vigente: boolean;
  vencido: string;
  /** La parte de lo vencido que es mora. */
  mora: string;
  por_vencer: string;
  /** YYYY-MM-DD; null si no hay nada por vencer. */
  proximo_vencimiento: string | null;
  saldo_a_favor: string;
  /** En el orden en que se imputa el pago. */
  items: FilaDeDeuda[];
};
