import { Create, useForm } from "@refinedev/antd";
import { useOne, useParsed } from "@refinedev/core";
import { HomeOutlined } from "@ant-design/icons";
import { PageTitle } from "../../components/page-title";
import { parseId } from "../../utils/filtros";
import type { BloqueRow } from "../bloques/types";
import { UnidadForm } from "./form";

export const UnidadCreate = () => {
  const { formProps, saveButtonProps } = useForm({});

  // Leer el edificio o el bloque que viene en la URL (desde "Ver unidades"), si vino.
  const { params } = useParsed<{ edificio_id?: string; bloque_id?: string }>();
  const bloqueId = parseId(params?.bloque_id);

  // Obtener el edificio del bloque cuando solo vino el bloque, para preelegir los dos selects.
  const { result: bloque } = useOne<BloqueRow>({
    resource: "bloques",
    id: bloqueId,
    queryOptions: { enabled: !!bloqueId },
  });
  const edificioId = bloque?.edificio_id ?? parseId(params?.edificio_id);

  return (
    <Create saveButtonProps={saveButtonProps} title={<PageTitle icon={<HomeOutlined />}>Crear unidad</PageTitle>}>
      <UnidadForm
        formProps={{
          ...formProps,
          initialValues: {
            estado: "DISPONIBLE",
            bloque_id: bloqueId,
            // El form preelige el select de Edificio con `bloque.edificio_id`, igual que en Editar.
            bloque: edificioId ? { edificio_id: edificioId } : undefined,
            ...formProps.initialValues,
          },
        }}
      />
    </Create>
  );
};
