export type FacturaInquilinoTipo = "FACTURA" | "NOTA_CREDITO";

export type FacturaInquilinoEstado = "EMITIDO" | "ANULADO";

export const FACTURA_INQUILINO_TIPO_LABEL: Record<FacturaInquilinoTipo, string> = {
  FACTURA: "Factura",
  NOTA_CREDITO: "Nota de crédito",
};

export const FACTURA_INQUILINO_ESTADO_LABEL: Record<FacturaInquilinoEstado, string> = {
  EMITIDO: "Emitida",
  ANULADO: "Anulada",
};

export const FACTURA_INQUILINO_ESTADO_COLOR: Record<FacturaInquilinoEstado, string> = {
  EMITIDO: "green",
  ANULADO: "default",
};

/** Una fila del listado de facturas y NC que la administradora le emitió al inquilino. */
export type FacturaInquilino = {
  id: number;
  tipo: FacturaInquilinoTipo;
  /** Número impreso, 001-001-0000123. */
  numero: string;
  /** YYYY-MM-DD */
  fecha: string;
  total: string;
  estado: FacturaInquilinoEstado;
  /** ISO 8601; solo si está anulada. */
  fecha_anulacion: string | null;
  motivo_anulacion: string | null;
  /** Número impreso de la factura que corrige; solo en una NC. */
  factura_asociada: string | null;
  /** Lo que debe de la factura; solo en una factura emitida. */
  saldo: string | null;
  /** Lo que le queda a favor de la NC; solo en una NC emitida. */
  saldo_a_favor: string | null;
};
