import { Create, useForm } from "@refinedev/antd";
import { useParsed } from "@refinedev/core";
import { ReconciliationOutlined } from "@ant-design/icons";
import { PageTitle } from "../../components/page-title";
import { parseId } from "../../utils/filtros";
import { CargoForm } from "./form";

export const CargoCreate = () => {
  const { formProps, saveButtonProps } = useForm({});

  // Arrancar con el contrato que viene en la URL (desde la lista de cargos filtrada por uno), si vino.
  const { params } = useParsed<{ contrato_id?: string }>();
  const contratoId = parseId(params?.contrato_id);

  return (
    <Create
      saveButtonProps={saveButtonProps}
      title={<PageTitle icon={<ReconciliationOutlined />}>Nuevo cargo</PageTitle>}
    >
      <CargoForm
        formProps={{
          ...formProps,
          initialValues: { deudor: "INQUILINO", tipo: "ALQUILER", contrato_id: contratoId, ...formProps.initialValues },
        }}
      />
    </Create>
  );
};
