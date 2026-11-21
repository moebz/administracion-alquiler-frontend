import { useState } from "react";
import { FileTextOutlined } from "@ant-design/icons";
import { List, useTable } from "@refinedev/antd";
import type { CrudFilter } from "@refinedev/core";
import { Select, Space, Table, Tag } from "antd";
import dayjs from "dayjs";
import { FilterBar } from "../../components/filter-bar";
import { PageTitle } from "../../components/page-title";
import { MontoCell } from "../cuentas-corrientes/movimientos-table";
import {
  CONTRATO_ALQUILER_ESTADO_COLOR,
  CONTRATO_ALQUILER_ESTADO_LABEL,
  CONTRATO_ALQUILER_ESTADO_OPTIONS,
} from "../contratos-alquiler/types";
import { armarTextoDeExpensas, armarTextoDeFin, armarTextoDeMora, armarTextoDeVencimiento } from "./textos";
import type { ContratoDelInquilino } from "./types";

type EstadoDelFiltro = ContratoDelInquilino["estado"];

// Los anulados no se muestran en el portal, así que tampoco se filtra por ellos.
const OPCIONES_DE_ESTADO = CONTRATO_ALQUILER_ESTADO_OPTIONS.filter((opcion) => opcion.value !== "ANULADO");

const ESTADO_POR_DEFECTO: EstadoDelFiltro = "VIGENTE";

/** Arma el filtro por estado que se le manda al backend, o ninguno para traer todos. */
const armarFiltros = (estado: EstadoDelFiltro | undefined): CrudFilter[] => {
  if (estado === undefined) {
    return [];
  }

  return [{ field: "estado", operator: "eq", value: estado }];
};

// Contratos del inquilino con la unidad, hasta cuándo van, el alquiler y las condiciones de pago. Arranca filtrado por vigentes.
export const InquilinoContratoList = () => {
  const [estado, setEstado] = useState<EstadoDelFiltro | undefined>(ESTADO_POR_DEFECTO);
  const { tableProps, setFilters } = useTable<ContratoDelInquilino>({
    resource: "inquilino/contratos",
    pagination: { mode: "off" },
    filters: { initial: armarFiltros(ESTADO_POR_DEFECTO) },
    syncWithLocation: false,
  });

  // Cambiar el estado filtrado; vacío trae todos.
  const filtrarPorEstado = (valor: EstadoDelFiltro | undefined) => {
    setEstado(valor);
    setFilters(armarFiltros(valor), "replace");
  };

  return (
    <List title={<PageTitle icon={<FileTextOutlined />}>Mis contratos</PageTitle>}>
      <FilterBar>
        <Space>
          <span>Estado</span>
          <Select
            style={{ minWidth: 160 }}
            allowClear
            placeholder="Todos"
            options={OPCIONES_DE_ESTADO}
            value={estado}
            onChange={filtrarPorEstado}
          />
        </Space>
      </FilterBar>
      <Table<ContratoDelInquilino>
        {...tableProps}
        rowKey="id"
        scroll={{ x: "max-content" }}
        locale={{ emptyText: "No hay contratos para mostrar." }}
      >
        <Table.Column title="Unidad" dataIndex="unidad" />
        <Table.Column
          title="Estado"
          dataIndex="estado"
          render={(estadoContrato: EstadoDelFiltro) => (
            <Tag color={CONTRATO_ALQUILER_ESTADO_COLOR[estadoContrato]}>{CONTRATO_ALQUILER_ESTADO_LABEL[estadoContrato]}</Tag>
          )}
        />
        <Table.Column
          title="Desde"
          dataIndex="fecha_inicio"
          render={(fecha: string) => dayjs(fecha).format("DD/MM/YYYY")}
        />
        <Table.Column title="Hasta" render={(_, contrato: ContratoDelInquilino) => armarTextoDeFin(contrato)} />
        <Table.Column
          title="Alquiler"
          dataIndex="monto_alquiler"
          align="right"
          render={(monto: string | null) => (monto ? <MontoCell monto={monto} /> : null)}
        />
        <Table.Column title="Vencimiento" render={(_, contrato: ContratoDelInquilino) => armarTextoDeVencimiento(contrato)} />
        <Table.Column title="Mora" dataIndex="mora_pct_diario" render={(mora: string) => armarTextoDeMora(mora)} />
        <Table.Column title="Expensas" render={(_, contrato: ContratoDelInquilino) => armarTextoDeExpensas(contrato)} />
      </Table>
    </List>
  );
};
