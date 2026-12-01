import { Create, useForm } from "@refinedev/antd";
import { useParsed } from "@refinedev/core";
import { parseId } from "../../utils/filtros";
import { BloqueForm } from "./form";

export const BloqueCreate = () => {
  const { formProps, saveButtonProps } = useForm({});

  // Arrancar con el edificio que viene en la URL (desde "Ver bloques" de un edificio), si vino.
  const { params } = useParsed<{ edificio_id?: string }>();
  const edificioId = parseId(params?.edificio_id);

  return (
    <Create saveButtonProps={saveButtonProps} title="Crear bloque">
      <BloqueForm formProps={{ ...formProps, initialValues: { edificio_id: edificioId, ...formProps.initialValues } }} />
    </Create>
  );
};
