import { useState } from "react";
import { List, useTable } from "@refinedev/antd";
import { usePermissions } from "@refinedev/core";
import { EditOutlined, HistoryOutlined, NodeIndexOutlined, StopOutlined } from "@ant-design/icons";
import { Alert, App, Button, Input, Space, Table, Tag, Tooltip, Typography } from "antd";
import dayjs from "dayjs";
import { Link, useNavigate, useSearchParams } from "react-router";
import { extractErrorMessage } from "../../providers/auth";
import { kyInstance } from "../../providers/data";
import { getFilteredId } from "../../utils/filtros";
import { formatMonto } from "../../utils/monto";
import { CargoListFilters } from "./cargo-list-filters";
import { CargoMarcaTag } from "./cargo-marca-tag";
import { CorreccionesModal } from "./correcciones-modal";
import { CorregirMontoModal } from "./corregir-monto-modal";
import { puedeCorregirMonto } from "./correccion";
import { MontoSegunProveedorTag } from "./monto-segun-proveedor-tag";
import { buildFiltrosCargos, FILTROS_CARGOS_INICIALES } from "./filtros";
import { CobrarModal } from "../cobros/cobrar-modal";
import { GENERAR_CARGOS_MANUAL_HABILITADO } from "../../providers/constants";
import { GenerarCargosModal } from "./generar-cargos-modal";
import { ReapuntarCargoModal } from "./reapuntar-cargo-modal";
import {
  CARGO_DEUDOR_COLOR,
  CARGO_DEUDOR_LABEL,
  CARGO_ESTADO_COLOR,
  CARGO_ESTADO_LABEL,
  CARGO_TIPO_LABEL,
  type CargoRow,
} from "./types";

export const CargoList = () => {
  // Prefiltrar por contrato cuando se llega desde "Ver cargos" del detalle de la unidad, por gasto desde el detalle del gasto, o por cargo desde una línea de factura.
  const [searchParams] = useSearchParams();
  const contratoParam = Number(searchParams.get("contrato_id"));
  const gastoParam = Number(searchParams.get("gasto_id"));
  const cargoParam = Number(searchParams.get("cargo_id"));
  // Mostrar todos los estados (no solo pendientes) cuando se llega a ver un cargo puntual, que puede estar pagado o anulado.
  const todosLosEstados = searchParams.get("todos_los_estados") === "1";
  const filtrosIniciales = {
    ...FILTROS_CARGOS_INICIALES,
    cargoId: cargoParam > 0 ? cargoParam : undefined,
    contratoId: contratoParam > 0 ? contratoParam : undefined,
    gastoId: gastoParam > 0 ? gastoParam : undefined,
    ...(todosLosEstados ? { estados: [] } : {}),
  };

  const { tableProps, tableQuery, filters, setFilters } = useTable<CargoRow>({
    syncWithLocation: true,
    filters: { initial: buildFiltrosCargos(filtrosIniciales) },
  });
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const { data: permissions } = usePermissions<string[]>({});
  const puedeGenerar = GENERAR_CARGOS_MANUAL_HABILITADO && (permissions?.includes("cargos.generar") ?? false);
  const puedeCrear = permissions?.includes("cargos.crear") ?? false;
  // Abrir Nuevo cargo con el contrato ya elegido si la lista está filtrada por uno (ej. desde "Ver cargos" de la unidad).
  const contratoFiltrado = getFilteredId(filters, "contrato_id");
  const crearCargo = () => {
    // Pasar el contrato del filtro, si hay; si no, abrir el formulario vacío.
    if (contratoFiltrado) {
      navigate(`/administrador/cargos/create?contrato_id=${contratoFiltrado}`);
      return;
    }
    navigate("/administrador/cargos/create");
  };
  const puedeAnular = permissions?.includes("cargos.anular") ?? false;
  const puedeReapuntar = permissions?.includes("cargos.reapuntar") ?? false;
  // Cobrar emite la factura (consume numeración del timbrado), así que exige los dos permisos.
  const puedeCobrar = (permissions?.includes("cobros.registrar") && permissions?.includes("facturas.emitir")) ?? false;

  const [generando, setGenerando] = useState(false);
  const [cobrando, setCobrando] = useState(false);
  const [reapuntando, setReapuntando] = useState<CargoRow | null>(null);
  const [corrigiendo, setCorrigiendo] = useState<CargoRow | null>(null);
  const [viendoHistorial, setViendoHistorial] = useState<CargoRow | null>(null);

  const anular = (cargo: CargoRow) => {
    let motivo = "";

    modal.confirm({
      title: "¿Anular este cargo?",
      content: (
        <>
          {cargo.gasto && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              message="Este cargo viene de un gasto: al anularlo, el gasto queda sin recuperar y lo absorbe la administradora."
            />
          )}
          <Input.TextArea
            rows={3}
            maxLength={255}
            placeholder="Motivo de la anulación"
            onChange={(event) => {
              motivo = event.target.value;
            }}
          />
        </>
      ),
      okText: "Anular",
      okButtonProps: { danger: true },
      cancelText: "Cancelar",
      onOk: async () => {
        if (!motivo.trim()) {
          message.error("Ingresá el motivo de la anulación.");
          throw new Error("motivo requerido");
        }

        const response = await kyInstance.patch(`cargos/${cargo.id}/anular`, { json: { motivo_anulacion: motivo } });
        if (!response.ok) {
          message.error(await extractErrorMessage(response, "No se pudo anular el cargo."));
          throw new Error("anulación rechazada");
        }

        message.success("Cargo anulado.");
        tableQuery.refetch();
      },
    });
  };

  return (
    <List
      title="Cargos"
      headerButtons={() => (
        <Space>
          {/* Cobrar es de un solo contrato: el botón aparece cuando la lista está filtrada por uno. */}
          {puedeCobrar && contratoParam > 0 && <Button onClick={() => setCobrando(true)}>Cobrar</Button>}
          {puedeGenerar && <Button onClick={() => setGenerando(true)}>Generar cargos</Button>}
          {puedeCrear && (
            <Button type="primary" onClick={crearCargo}>
              Nuevo cargo
            </Button>
          )}
        </Space>
      )}
    >
      <CargoListFilters inicial={filtrosIniciales} onChange={(filters) => setFilters(filters, "replace")} />
      <Table {...tableProps} rowKey="id" scroll={{ x: "max-content" }}>
        <Table.Column
          title="Deudor"
          dataIndex="persona"
          render={(persona: CargoRow["persona"], record: CargoRow) => (
            <>
              <Tag color={CARGO_DEUDOR_COLOR[record.deudor]}>{CARGO_DEUDOR_LABEL[record.deudor]}</Tag>
              <div>{persona.nombre}</div>
            </>
          )}
        />
        <Table.Column
          title="Unidad"
          dataIndex="unidad"
          render={(unidad: CargoRow["unidad"]) => (
            <Link to={`/administrador/unidades/show/${unidad.id}`}>
              {unidad.bloque.edificio.nombre} - {unidad.bloque.nombre} - {unidad.numero}
            </Link>
          )}
        />
        <Table.Column
          title="Cargo"
          dataIndex="descripcion"
          render={(descripcion: CargoRow["descripcion"], record: CargoRow) => (
            <>
              <div>
                {record.gasto ? (
                  <Tooltip title="Ver el gasto de origen">
                    <Link to={`/administrador/gastos/show/${record.gasto.id}`}>{descripcion}</Link>
                  </Tooltip>
                ) : (
                  descripcion
                )}
              </div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Tipo: {CARGO_TIPO_LABEL[record.tipo]} · Período: {dayjs(`${record.periodo}-01`).format("MM/YYYY")}
              </Typography.Text>
              {/* Enlazar al cargo que corrige el ajuste, aunque esté pagado o anulado. */}
              {record.cargo_ref_id && (
                <div style={{ fontSize: 12 }}>
                  <Link to={`/administrador/cargos?cargo_id=${record.cargo_ref_id}&todos_los_estados=1`}>
                    Corrige el cargo {record.cargo_ref_id}
                  </Link>
                </div>
              )}
            </>
          )}
        />
        <Table.Column
          title="Monto"
          dataIndex="monto"
          render={(monto: CargoRow["monto"], record: CargoRow) => (
            <>
              <div>{formatMonto(monto)}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                IVA {record.tasa_iva}%
              </Typography.Text>
              {/* Mostrar el monto vigente cuando los ajustes activos lo cambian: es lo que el deudor debe por el cargo. */}
              {Number(record.monto_vigente) !== Number(monto) && (
                <div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Con ajustes: {formatMonto(record.monto_vigente)}
                  </Typography.Text>
                </div>
              )}
            </>
          )}
        />
        <Table.Column
          title="Facturado"
          dataIndex="facturado"
          render={(facturado: CargoRow["facturado"]) => formatMonto(facturado)}
        />
        <Table.Column
          title="Cobrado"
          dataIndex="cobrado"
          render={(cobrado: CargoRow["cobrado"]) => formatMonto(cobrado)}
        />
        <Table.Column
          title="Saldo"
          dataIndex="saldo"
          render={(saldo: CargoRow["saldo"], record: CargoRow) => (
            <>
              <div>{formatMonto(saldo)}</div>
              {/* Mostrar la mora solo si corre: es lo que se suma al saldo al cobrar. */}
              {Number(record.mora_al_dia) > 0 && (
                <Typography.Text type="danger" style={{ fontSize: 12 }}>
                  + mora {formatMonto(record.mora_al_dia)} ({record.dias_atraso} días)
                </Typography.Text>
              )}
            </>
          )}
        />
        <Table.Column
          title="Vencimiento"
          dataIndex="fecha_vencimiento"
          render={(fecha: CargoRow["fecha_vencimiento"]) => (fecha ? dayjs(fecha).format("DD/MM/YYYY") : "—")}
        />
        <Table.Column
          title="Estado"
          dataIndex="estado"
          render={(estado: CargoRow["estado"], record: CargoRow) => (
            <Space size={4} wrap>
              <Tooltip title={record.motivo_anulacion}>
                <Tag color={CARGO_ESTADO_COLOR[estado]}>{CARGO_ESTADO_LABEL[estado]}</Tag>
              </Tooltip>
              {record.marca && (
                <CargoMarcaTag marca={record.marca} deudor={record.deudor} accion={record.accion_sugerida} tasaIva={record.tasa_iva} />
              )}
              {record.monto_segun_proveedor !== null && (
                <MontoSegunProveedorTag montoSegunProveedor={record.monto_segun_proveedor} monto={record.monto} />
              )}
              {puedeReapuntar && (record.accion_sugerida?.candidatas.length ?? 0) > 0 && (
                <Tooltip title="Reapuntar a la factura de reemplazo del proveedor">
                  <Button size="small" icon={<NodeIndexOutlined />} onClick={() => setReapuntando(record)} />
                </Tooltip>
              )}
              {puedeCorregirMonto(record, permissions) && (
                <Tooltip title="Corregir monto">
                  <Button size="small" icon={<EditOutlined />} onClick={() => setCorrigiendo(record)} />
                </Tooltip>
              )}
              {record.tiene_correcciones && (
                <Tooltip title="Historial de correcciones">
                  <Button size="small" icon={<HistoryOutlined />} onClick={() => setViendoHistorial(record)} />
                </Tooltip>
              )}
              {puedeAnular && estado !== "ANULADO" && (
                <Tooltip title="Anular cargo">
                  <Button size="small" danger icon={<StopOutlined />} onClick={() => anular(record)} />
                </Tooltip>
              )}
            </Space>
          )}
        />
      </Table>
      {reapuntando && (
        <ReapuntarCargoModal
          cargo={reapuntando}
          onClose={() => setReapuntando(null)}
          onSuccess={() => {
            setReapuntando(null);
            tableQuery.refetch();
          }}
        />
      )}
      {corrigiendo && (
        <CorregirMontoModal
          cargo={corrigiendo}
          onClose={() => setCorrigiendo(null)}
          onSuccess={() => {
            setCorrigiendo(null);
            tableQuery.refetch();
          }}
        />
      )}
      {viendoHistorial && <CorreccionesModal cargo={viendoHistorial} onClose={() => setViendoHistorial(null)} />}
      {cobrando && contratoParam > 0 && <CobrarModal contratoId={contratoParam} onClose={() => setCobrando(false)} />}
      {puedeGenerar && generando && (
        <GenerarCargosModal
          onClose={() => setGenerando(false)}
          onSuccess={() => {
            setGenerando(false);
            tableQuery.refetch();
          }}
        />
      )}
    </List>
  );
};
