import { useState } from "react";
import { FilePdfOutlined, HomeOutlined, WalletOutlined } from "@ant-design/icons";
import { List, useTable } from "@refinedev/antd";
import { App, Button, Descriptions, Empty, Space, Table, Tag, Tooltip, Typography } from "antd";
import dayjs from "dayjs";
import { PageTitle } from "../../components/page-title";
import { SectionDivider } from "../../components/section-divider";
import { descargarPdfDeDocumentoVenta } from "../../utils/descargar";
import { formatMonto } from "../../utils/monto";
import {
  armarTextoDeEstado,
  armarTextoDeMora,
  armarTextoDePeriodo,
  armarTextoDeProximoVencimiento,
  armarTextoDeVencido,
  TEXTO_DE_SALDO_A_FAVOR,
} from "./textos";
import type { DeudaDeContrato, FilaDeDeuda } from "./types";

// Mi deuda: lo que el inquilino debe hoy en cada contrato, con la mora del día. Solo lee y baja el PDF de las facturas abiertas.
export const InquilinoDeuda = () => {
  const { message } = App.useApp();
  const { tableProps } = useTable<DeudaDeContrato>({ resource: "inquilino/deuda", pagination: { mode: "off" } });
  const [descargandoId, setDescargandoId] = useState<number>();
  const contratos = tableProps.dataSource ?? [];

  // Descargar el PDF de la factura abierta, o mostrar por qué no se pudo.
  const descargarPdf = async (fila: FilaDeDeuda) => {
    if (fila.documento_venta_id === null || fila.numero_factura === null) {
      return;
    }

    setDescargandoId(fila.documento_venta_id);
    try {
      await descargarPdfDeDocumentoVenta(fila.documento_venta_id, "FACTURA", fila.numero_factura, "inquilino/");
    } catch (error) {
      message.error((error as { message?: string }).message ?? "No se pudo descargar el PDF.");
    } finally {
      setDescargandoId(undefined);
    }
  };

  return (
    <List title={<PageTitle icon={<WalletOutlined />}>Mi deuda</PageTitle>} headerButtons={() => null}>
      {/* Sin ningún contrato no hay nada que mostrar. */}
      {!tableProps.loading && contratos.length === 0 && <Empty description="No tenés contratos de alquiler." />}
      {contratos.map((contrato) => (
        <div key={contrato.contrato_id}>
          <SectionDivider icon={<HomeOutlined />}>
            <Space size={8}>
              {contrato.unidad}
              {!contrato.vigente && <Tag>Contrato terminado</Tag>}
            </Space>
          </SectionDivider>
          <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Vencido">{armarTextoDeVencido(contrato.vencido, contrato.mora)}</Descriptions.Item>
            <Descriptions.Item label="Por vencer">{formatMonto(contrato.por_vencer)}</Descriptions.Item>
            <Descriptions.Item label="Próximo vencimiento">
              {armarTextoDeProximoVencimiento(contrato.proximo_vencimiento)}
            </Descriptions.Item>
            {/* Mostrar el saldo a favor solo si hay. */}
            {Number(contrato.saldo_a_favor) > 0 && (
              <Descriptions.Item label="Saldo a favor">
                {formatMonto(contrato.saldo_a_favor)} ({TEXTO_DE_SALDO_A_FAVOR})
              </Descriptions.Item>
            )}
          </Descriptions>
          {/* Sin filas el inquilino está al día. */}
          {contrato.items.length === 0 ? (
            <Typography.Paragraph>Estás al día: no tenés nada pendiente de pago.</Typography.Paragraph>
          ) : (
            <Table<FilaDeDeuda>
              dataSource={contrato.items}
              rowKey={(fila) => `${fila.descripcion}-${fila.fecha_vencimiento}-${fila.documento_venta_id ?? ""}`}
              pagination={false}
              scroll={{ x: "max-content" }}
            >
              <Table.Column
                title="Concepto"
                dataIndex="descripcion"
                render={(descripcion: string, fila: FilaDeDeuda) => {
                  const avisoDeMora = armarTextoDeMora(fila);

                  return (
                    <Space size={4} wrap>
                      {/* Avisar en un tooltip que la mora del día sigue sumando. */}
                      <Tooltip title={avisoDeMora}>{descripcion}</Tooltip>
                      {/* La factura abierta se descarga en PDF. */}
                      {fila.documento_venta_id !== null && (
                        <Tooltip title="Descargar PDF">
                          <Button
                            size="small"
                            icon={<FilePdfOutlined />}
                            loading={descargandoId === fila.documento_venta_id}
                            onClick={() => descargarPdf(fila)}
                          />
                        </Tooltip>
                      )}
                    </Space>
                  );
                }}
              />
              <Table.Column
                title="Período"
                dataIndex="periodo"
                render={(periodo: string | null) => armarTextoDePeriodo(periodo)}
              />
              <Table.Column
                title="Vence"
                dataIndex="fecha_vencimiento"
                render={(fecha: string) => dayjs(fecha).format("DD/MM/YYYY")}
              />
              <Table.Column
                title="Estado"
                render={(_, fila: FilaDeDeuda) => {
                  const estado = armarTextoDeEstado(fila);
                  return <Tag color={estado.color}>{estado.etiqueta}</Tag>;
                }}
              />
              <Table.Column title="Saldo" dataIndex="saldo" align="right" render={(saldo: string) => formatMonto(saldo)} />
            </Table>
          )}
        </div>
      ))}
    </List>
  );
};
