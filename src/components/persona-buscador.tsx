import { useState } from "react";
import { useSelect } from "@refinedev/antd";
import { Alert, Button, Col, Form, Input, Row, Select, Space } from "antd";
import type { FormInstance } from "antd";
import { kyInstance } from "../providers/data";

type PersonaBuscadorResultado = {
  found: boolean;
  id?: number;
  nombre?: string;
  telefono?: string | null;
  email_contacto?: string | null;
  ya_es_proveedor?: boolean;
};

type Props = {
  form: FormInstance;
};

// Buscador de deduplicación: antes de crear un Proveedor se busca si la
// persona ya existe por tipo + número de documento, para reusarla en vez de
// duplicarla (ver ARQUITECTURA.md, "Personas, usuarios y proveedores"). El
// alta de Usuario ya no pasa por acá: usa una persona ya elegida desde el
// listado de Personas (ver pages/users/create.tsx).
export const PersonaBuscador = ({ form }: Props) => {
  const { selectProps: tipoIdentificacionSelectProps } = useSelect({
    resource: "tipos-identificacion",
    // Pedir la lista entera: el backend de tipos-identificacion pagina si recibe _start/_end.
    pagination: { mode: "off" },
    optionLabel: "nombre",
    optionValue: "id",
  });

  const [buscando, setBuscando] = useState(false);
  const [resultado, setResultado] = useState<PersonaBuscadorResultado | null>(null);

  const buscar = async () => {
    const tipoIdentificacionId = form.getFieldValue(["persona", "tipo_identificacion_id"]);
    const documento = form.getFieldValue(["persona", "documento"]);
    if (!tipoIdentificacionId || !documento) {
      return;
    }

    setBuscando(true);
    try {
      const data = await kyInstance
        .get("personas/buscar", { searchParams: { tipo_identificacion_id: tipoIdentificacionId, documento } })
        .json<PersonaBuscadorResultado>();

      setResultado(data);
      form.setFieldsValue({
        persona_id: data.found ? data.id : undefined,
        persona: {
          tipo_identificacion_id: tipoIdentificacionId,
          documento,
          nombre: data.found ? data.nombre : undefined,
          telefono: data.found ? (data.telefono ?? undefined) : undefined,
          email_contacto: data.found ? (data.email_contacto ?? undefined) : undefined,
        },
      });
    } finally {
      setBuscando(false);
    }
  };

  const buscarDeNuevo = () => {
    setResultado(null);
    form.setFieldsValue({ persona_id: undefined });
  };

  const personaEncontrada = resultado?.found ?? false;
  const hayConflicto = personaEncontrada && resultado?.ya_es_proveedor;

  return (
    <>
      <Form.Item name="persona_id" hidden>
        <Input />
      </Form.Item>
      <Space align="start" wrap>
        <Form.Item
          label="Tipo de identificación"
          name={["persona", "tipo_identificacion_id"]}
          rules={[{ required: true }]}
        >
          <Select {...tipoIdentificacionSelectProps} style={{ width: 160 }} disabled={personaEncontrada} />
        </Form.Item>
        <Form.Item label="Documento" name={["persona", "documento"]} rules={[{ required: true }]}>
          <Input style={{ width: 160 }} disabled={personaEncontrada} />
        </Form.Item>
        <Form.Item label=" ">
          {personaEncontrada ? (
            <Button onClick={buscarDeNuevo}>Buscar otra persona</Button>
          ) : (
            <Button onClick={buscar} loading={buscando}>
              Buscar
            </Button>
          )}
        </Form.Item>
      </Space>
      {resultado && (
        <Alert
          type={hayConflicto ? "error" : personaEncontrada ? "info" : "warning"}
          showIcon
          style={{ marginBottom: 16 }}
          message={
            hayConflicto
              ? "Esta persona ya es proveedor."
              : personaEncontrada
                ? "Persona encontrada, se reutilizarán sus datos."
                : "No se encontró ninguna persona con ese documento, se creará una nueva."
          }
        />
      )}
      <Row gutter={16}>
        <Col xs={24}>
          <Form.Item label="Nombre" name={["persona", "nombre"]} rules={[{ required: true }]}>
            <Input disabled={personaEncontrada} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Teléfono" name={["persona", "telefono"]}>
            <Input disabled={personaEncontrada} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Email de contacto" name={["persona", "email_contacto"]}>
            <Input disabled={personaEncontrada} />
          </Form.Item>
        </Col>
      </Row>
    </>
  );
};
