import { EditButton, List, useTable } from "@refinedev/antd";
import { useGo } from "@refinedev/core";
import { App, Button, Space, Table, Tag, Tooltip } from "antd";
import { CheckCircleOutlined, StopOutlined } from "@ant-design/icons";
import { ActiveFilterSwitch } from "../../components/active-filter-switch";
import { kyInstance } from "../../providers/data";
import { extractErrorMessage } from "../../providers/auth";
import type { EdificioRow } from "./types";

export const EdificioList = () => {
  const { tableProps, tableQuery, filters, setFilters, setCurrentPage } = useTable<EdificioRow>({
    syncWithLocation: true,
    filters: {
      initial: [{ field: "is_active", operator: "eq", value: true }],
    },
  });
  const { message, modal } = App.useApp();
  const go = useGo();

  const verBloques = (record: EdificioRow) =>
    go({
      to: { resource: "bloques", action: "list" },
      query: {
        filters: [
          { field: "edificio_id", operator: "eq", value: record.id },
          { field: "is_active", operator: "eq", value: true },
        ],
      },
    });

  const verUnidades = (record: EdificioRow) =>
    go({
      to: { resource: "unidades", action: "list" },
      query: {
        filters: [
          { field: "edificio_id", operator: "eq", value: record.id },
          { field: "is_active", operator: "eq", value: true },
        ],
      },
    });

  const showInactive = !filters.some((filter) => "field" in filter && filter.field === "is_active");
  const toggleShowInactive = (checked: boolean) => {
    // Volver a la página 1: con el otro filtro, la página actual puede quedar vacía.
    setCurrentPage(1);
    setFilters(checked ? [] : [{ field: "is_active", operator: "eq", value: true }], "replace");
  };

  const toggleActive = async (record: EdificioRow) => {
    const action = record.is_active ? "deactivate" : "activate";
    const response = await kyInstance.patch(`edificios/${record.id}/${action}`);
    if (response.ok) {
      message.success(record.is_active ? "Edificio desactivado." : "Edificio activado.");
      tableQuery.refetch();
    } else {
      message.error(await extractErrorMessage(response, "No se pudo actualizar el estado."));
    }
  };

  return (
    <List
      headerButtons={({ defaultButtons }) => (
        <>
          <ActiveFilterSwitch checked={showInactive} onChange={toggleShowInactive} />
          {defaultButtons}
        </>
      )}
    >
      <Table {...tableProps} rowKey="id">
        <Table.Column dataIndex="nombre" title="Nombre" />
        <Table.Column dataIndex={["ciudad", "nombre"]} title="Ciudad" />
        <Table.Column
          title="Administración"
          dataIndex="administracion"
          render={(administracion: EdificioRow["administracion"]) => administracion?.nombre ?? "—"}
        />
        <Table.Column dataIndex="direccion" title="Dirección" />
        <Table.Column dataIndex="superficie_m2" title="Superficie (m²)" />
        <Table.Column
          title="Estacionamiento"
          dataIndex="tiene_estacionamiento"
          render={(tieneEstacionamiento: boolean) => (tieneEstacionamiento ? "Sí" : "No")}
        />
        <Table.Column dataIndex="bloques_count" title="Bloques" />
        <Table.Column
          title="Estado"
          dataIndex="is_active"
          render={(isActive: boolean) => (
            <Tag color={isActive ? "green" : "red"}>{isActive ? "Activo" : "Inactivo"}</Tag>
          )}
        />
        <Table.Column
          title="Acciones"
          dataIndex="actions"
          render={(_, record: EdificioRow) => (
            <Space>
              <Button size="small" onClick={() => verBloques(record)}>
                Ver bloques
              </Button>
              <Button size="small" onClick={() => verUnidades(record)}>
                Ver unidades
              </Button>
              <Tooltip title="Editar edificio">
                <EditButton hideText size="small" recordItemId={record.id} />
              </Tooltip>
              <Tooltip title={record.is_active ? "Desactivar edificio" : "Activar edificio"}>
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
                      title: "¿Desactivar este edificio?",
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
