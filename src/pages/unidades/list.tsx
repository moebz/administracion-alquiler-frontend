import { EditButton, List, ShowButton, useTable } from "@refinedev/antd";
import { useGo } from "@refinedev/core";
import { App, Button, Space, Table, Tag, Tooltip } from "antd";
import { CheckCircleOutlined, StopOutlined } from "@ant-design/icons";
import { ActiveFilterSwitch } from "../../components/active-filter-switch";
import { kyInstance } from "../../providers/data";
import { extractErrorMessage } from "../../providers/auth";
import { getFilteredId } from "../../utils/filtros";
import { OcupacionTag } from "./ocupacion-tag";
import { UNIDAD_ESTADO_COLOR, UNIDAD_ESTADO_LABEL, type UnidadRow } from "./types";

export const UnidadList = () => {
  const { tableProps, tableQuery, filters, setFilters } = useTable<UnidadRow>({
    syncWithLocation: true,
    filters: {
      initial: [{ field: "is_active", operator: "eq", value: true }],
    },
  });
  const { message, modal } = App.useApp();
  const go = useGo();

  // Abrir Crear con el edificio o el bloque ya elegido si el listado está filtrado por uno
  // (ej. desde "Ver unidades" de un edificio o de un bloque).
  const edificioId = getFilteredId(filters, "edificio_id");
  const bloqueId = getFilteredId(filters, "bloque_id");
  const crearEnUbicacion = () =>
    go({ to: { resource: "unidades", action: "create" }, query: { edificio_id: edificioId, bloque_id: bloqueId } });

  const showInactive = !filters.some((filter) => "field" in filter && filter.field === "is_active");
  const toggleShowInactive = (checked: boolean) => {
    const otrosFiltros = filters.filter((filter) => !("field" in filter) || filter.field !== "is_active");
    setFilters(checked ? otrosFiltros : [...otrosFiltros, { field: "is_active", operator: "eq", value: true }], "replace");
  };

  const toggleActive = async (record: UnidadRow) => {
    const action = record.is_active ? "deactivate" : "activate";
    const response = await kyInstance.patch(`unidades/${record.id}/${action}`);
    if (response.ok) {
      message.success(record.is_active ? "Unidad desactivada." : "Unidad activada.");
      tableQuery.refetch();
    } else {
      message.error(await extractErrorMessage(response, "No se pudo actualizar el estado."));
    }
  };

  return (
    <List
      createButtonProps={edificioId || bloqueId ? { onClick: crearEnUbicacion } : undefined}
      headerButtons={({ defaultButtons }) => (
        <>
          <ActiveFilterSwitch checked={showInactive} onChange={toggleShowInactive} />
          {defaultButtons}
        </>
      )}
    >
      <Table {...tableProps} rowKey="id">
        <Table.Column dataIndex="numero" title="Número" />
        <Table.Column
          title="Edificio"
          dataIndex="bloque"
          render={(bloque: UnidadRow["bloque"]) => bloque.edificio.nombre}
        />
        <Table.Column
          title="Bloque"
          dataIndex="bloque"
          render={(bloque: UnidadRow["bloque"]) => bloque.nombre}
        />
        <Table.Column
          title="Propietario"
          dataIndex="propietario"
          render={(propietario: UnidadRow["propietario"]) => propietario.nombre}
        />
        <Table.Column dataIndex="piso" title="Piso" />
        <Table.Column
          title="Estado"
          dataIndex="estado"
          render={(estado: UnidadRow["estado"]) => (
            <Tag color={UNIDAD_ESTADO_COLOR[estado]}>{UNIDAD_ESTADO_LABEL[estado]}</Tag>
          )}
        />
        <Table.Column
          title="Ocupación"
          dataIndex="contrato_vigente_fecha_fin"
          render={(_, record: UnidadRow) => <OcupacionTag unidad={record} />}
        />
        <Table.Column
          title="Activa"
          dataIndex="is_active"
          render={(isActive: boolean) => <Tag color={isActive ? "green" : "red"}>{isActive ? "Activa" : "Inactiva"}</Tag>}
        />
        <Table.Column
          title="Acciones"
          dataIndex="actions"
          render={(_, record: UnidadRow) => (
            <Space>
              {/* Ver detalle es la puerta de entrada a contrato y gastos de
                  la unidad (pages/unidades/show.tsx) — de ahí que ya no haya
                  botones de "Crear contrato" / "Registrar gasto" acá. */}
              <ShowButton hideText size="small" recordItemId={record.id} />
              <Tooltip title="Editar unidad">
                <EditButton hideText size="small" recordItemId={record.id} />
              </Tooltip>
              <Tooltip title={record.is_active ? "Desactivar unidad" : "Activar unidad"}>
                <Button
                  size="small"
                  danger={record.is_active}
                  icon={record.is_active ? <StopOutlined /> : <CheckCircleOutlined />}
                  onClick={() => {
                    if (!record.is_active) {
                      toggleActive(record);
                      return;
                    }
                    modal.confirm({
                      title: "¿Desactivar esta unidad?",
                      okText: "Desactivar",
                      okButtonProps: { danger: true },
                      onOk: () => toggleActive(record),
                    });
                  }}
                />
              </Tooltip>
            </Space>
          )}
        />
      </Table>
    </List>
  );
};
