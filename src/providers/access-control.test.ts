import { describe, expect, it } from "vitest";
import { canAccessResource, requiredPermission } from "./access-control";

describe("requiredPermission", () => {
  it("resuelve list/show a .ver, create a .crear, edit a .editar y delete a .gestionar_estado", () => {
    expect(requiredPermission("bancos", "list")).toBe("bancos.ver");
    expect(requiredPermission("bancos", "show")).toBe("bancos.ver");
    expect(requiredPermission("bancos", "create")).toBe("bancos.crear");
    expect(requiredPermission("bancos", "edit")).toBe("bancos.editar");
    expect(requiredPermission("bancos", "delete")).toBe("bancos.gestionar_estado");
  });

  it("resuelve fondos igual que bancos (mismo patron crear/editar/gestionar_estado)", () => {
    expect(requiredPermission("fondos", "list")).toBe("fondos.ver");
    expect(requiredPermission("fondos", "create")).toBe("fondos.crear");
    expect(requiredPermission("fondos", "edit")).toBe("fondos.editar");
    expect(requiredPermission("fondos", "delete")).toBe("fondos.gestionar_estado");
  });

  it("resuelve compras (ver-only) igual que bancos para list/show", () => {
    expect(requiredPermission("compras", "list")).toBe("compras.ver");
    expect(requiredPermission("compras", "show")).toBe("compras.ver");
  });

  it("resuelve cuentas-corrientes a cuenta_corriente.ver para list/show", () => {
    expect(requiredPermission("cuentas-corrientes", "list")).toBe("cuenta_corriente.ver");
    expect(requiredPermission("cuentas-corrientes", "show")).toBe("cuenta_corriente.ver");
  });

  it("resuelve rendiciones a rendiciones.ver para show", () => {
    expect(requiredPermission("rendiciones", "show")).toBe("rendiciones.ver");
  });

  it("resuelve cobros a cobros.ver para list/show", () => {
    expect(requiredPermission("cobros", "list")).toBe("cobros.ver");
    expect(requiredPermission("cobros", "show")).toBe("cobros.ver");
  });

  it("resuelve pagos-proveedor a su alias de grupo real (pagos)", () => {
    expect(requiredPermission("pagos-proveedor", "list")).toBe("pagos.ver");
    expect(requiredPermission("pagos-proveedor", "show")).toBe("pagos.ver");
  });

  it("resuelve cada alias de resource a su grupo de permisos real", () => {
    expect(requiredPermission("personas-todos", "list")).toBe("personas.ver");
    expect(requiredPermission("personas", "create")).toBe("personas.crear");
    expect(requiredPermission("users", "edit")).toBe("usuarios.editar");
    expect(requiredPermission("contratos-alquiler", "list")).toBe("contratos_alquiler.ver");
    expect(requiredPermission("tipos-identificacion", "list")).toBe("tipos_identificacion.ver");
    expect(requiredPermission("tipos-relacion", "list")).toBe("tipos_relacion.ver");
    expect(requiredPermission("medios-pago", "list")).toBe("medios_pago.ver");
    expect(requiredPermission("medios-pago", "create")).toBe("medios_pago.crear");
    expect(requiredPermission("edificios-todos", "list")).toBe("edificios.ver");
    expect(requiredPermission("proveedores-todos", "list")).toBe("proveedores.ver");
  });

  it("resuelve cargos al patron estandar", () => {
    expect(requiredPermission("cargos", "list")).toBe("cargos.ver");
    expect(requiredPermission("cargos", "create")).toBe("cargos.crear");
  });

  it("resuelve establecimientos y puntos-expedicion al patron estandar, y timbrados a un unico permiso administrar", () => {
    expect(requiredPermission("establecimientos", "create")).toBe("establecimientos.crear");
    expect(requiredPermission("puntos-expedicion", "list")).toBe("puntos_expedicion.ver");
    expect(requiredPermission("puntos-expedicion", "delete")).toBe("puntos_expedicion.gestionar_estado");
    expect(requiredPermission("timbrados", "list")).toBe("timbrados.ver");
    expect(requiredPermission("timbrados", "create")).toBe("timbrados.administrar");
    expect(requiredPermission("timbrados", "edit")).toBe("timbrados.administrar");
  });

  it("resuelve empresa a un unico permiso editar, que gatea ver y editar", () => {
    expect(requiredPermission("empresa", "list")).toBe("empresa.editar");
    expect(requiredPermission("empresa", "edit")).toBe("empresa.editar");
  });

  it("permite empresa solo con acceso.administrador y empresa.editar, y la cuenta como hijo de facturacion", () => {
    expect(canAccessResource(["acceso.administrador"], "empresa", "list")).toBe(false);
    expect(canAccessResource(["empresa.editar"], "empresa", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "empresa.editar"], "empresa", "list")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "empresa.editar"], "facturacion", "list")).toBe(true);
  });

  it("resuelve roles a roles.administrar sin importar la accion", () => {
    expect(requiredPermission("roles", "list")).toBe("roles.administrar");
    expect(requiredPermission("roles", "create")).toBe("roles.administrar");
    expect(requiredPermission("roles", "delete")).toBe("roles.administrar");
  });

  it("resuelve gastos a un unico permiso (solicitar) para crear y editar", () => {
    expect(requiredPermission("gastos", "list")).toBe("gastos.ver");
    expect(requiredPermission("gastos", "create")).toBe("gastos.solicitar");
    expect(requiredPermission("gastos", "edit")).toBe("gastos.solicitar");
  });

  it("resuelve catalogos (agrupador sin permiso propio) a acceso.administrador", () => {
    expect(requiredPermission("catalogos", "list")).toBe("acceso.administrador");
  });

  it("devuelve null para resources agrupadores sin entrada en FIXED_PERMISSION", () => {
    expect(requiredPermission("algo-agrupador-sin-declarar", "list")).toBeNull();
  });

  it("devuelve null para resources desconocidos", () => {
    expect(requiredPermission("algo-inventado", "list")).toBeNull();
  });

  it("resuelve las pantallas de propietario a un unico permiso sin importar la accion", () => {
    expect(requiredPermission("propietario/gastos", "list")).toBe("gastos.aprobar_propio");
    expect(requiredPermission("propietario/gastos", "edit")).toBe("gastos.aprobar_propio");
  });

  it("resuelve el inicio, la cuenta, las rendiciones, las facturas y las transferencias del portal a cuenta_corriente.ver_propia", () => {
    for (const resource of ["propietario/inicio", "propietario/cuenta", "propietario/rendiciones", "propietario/facturas-venta", "propietario/transferencias"]) {
      expect(requiredPermission(resource, "list")).toBe("cuenta_corriente.ver_propia");
    }

    expect(requiredPermission("propietario/rendiciones", "show")).toBe("cuenta_corriente.ver_propia");
  });

  it("resuelve Mis unidades del portal a unidades.ver_propias", () => {
    expect(requiredPermission("propietario/unidades", "list")).toBe("unidades.ver_propias");
  });

  it("resuelve Mis contratos del portal del propietario a contratos_alquiler.ver_propios", () => {
    expect(requiredPermission("propietario/contratos", "list")).toBe("contratos_alquiler.ver_propios");
  });

  it("resuelve Mi deuda, Mis facturas y Mis contratos del portal del inquilino a su permiso propio", () => {
    expect(requiredPermission("inquilino/deuda", "list")).toBe("cargos.ver_propios");
    expect(requiredPermission("inquilino/facturas-venta", "list")).toBe("facturas.ver_propias");
    expect(requiredPermission("inquilino/contratos", "list")).toBe("contratos_alquiler.ver_propios");
  });

  it("resuelve la lista de solicitudes de transferencia del panel interno a rendiciones.ver", () => {
    expect(requiredPermission("solicitudes-transferencia", "list")).toBe("rendiciones.ver");
  });

  it("resuelve cuentas-por-cobrar a su permiso propio y el agrupador reportes a acceso.administrador", () => {
    expect(requiredPermission("cuentas-por-cobrar", "list")).toBe("cuentas_por_cobrar.ver");
    expect(requiredPermission("reportes", "list")).toBe("acceso.administrador");
  });

  it("resuelve cuentas-por-pagar a su permiso propio", () => {
    expect(requiredPermission("cuentas-por-pagar", "list")).toBe("cuentas_por_pagar.ver");
  });

  it("resuelve ingresos-egresos a su permiso propio", () => {
    expect(requiredPermission("ingresos-egresos", "list")).toBe("ingresos_egresos.ver");
  });
});

describe("canAccessResource", () => {
  it("deniega un recurso con su permiso propio si falta el acceso a la seccion", () => {
    expect(canAccessResource(["edificios.ver"], "edificios", "list")).toBe(false);
  });

  it("permite un recurso con su permiso propio y el acceso a la seccion", () => {
    expect(canAccessResource(["edificios.ver", "acceso.administrador"], "edificios", "list")).toBe(true);
  });

  it("deniega si tiene el acceso a la seccion pero no el permiso del recurso", () => {
    expect(canAccessResource(["acceso.administrador"], "edificios", "list")).toBe(false);
  });

  it("deniega fondos a quien no tiene fondos.ver (regresion: faltaba en RESOURCES_WITH_PERMISSIONS)", () => {
    expect(canAccessResource(["acceso.administrador", "edificios.ver"], "fondos", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "fondos.ver"], "fondos", "list")).toBe(true);
  });

  it("permite abrir una compra a quien tiene rendiciones.ver, pero no listarlas", () => {
    expect(canAccessResource(["acceso.administrador", "rendiciones.ver"], "compras", "show")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "rendiciones.ver"], "compras", "list")).toBe(false);
    expect(canAccessResource(["rendiciones.ver"], "compras", "show")).toBe(false);
  });

  it("deniega compras/pagos-proveedor/cobros a quien no tiene el permiso .ver correspondiente", () => {
    expect(canAccessResource(["acceso.administrador", "edificios.ver"], "compras", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "compras.ver"], "compras", "list")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "edificios.ver"], "pagos-proveedor", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "pagos.ver"], "pagos-proveedor", "list")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "edificios.ver"], "cobros", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "cobros.ver"], "cobros", "list")).toBe(true);
  });

  it("permite sin chequear nada para un resource agrupador sin entrada en FIXED_PERMISSION", () => {
    expect(canAccessResource([], "algo-agrupador-sin-declarar", "list")).toBe(true);
  });

  it("deniega catalogos (agrupador admin-only) a quien no tiene acceso.administrador", () => {
    expect(canAccessResource(["acceso.propietario", "bancos.ver"], "catalogos", "list")).toBe(false);
    expect(canAccessResource([], "catalogos", "list")).toBe(false);
  });

  it("deniega catalogos a quien tiene acceso.administrador pero ningun permiso de catalogo (regresion: submenu vacio)", () => {
    expect(canAccessResource(["acceso.administrador", "edificios.ver"], "catalogos", "list")).toBe(false);
  });

  it("permite catalogos a quien tiene acceso.administrador y al menos un permiso de catalogo hijo", () => {
    expect(canAccessResource(["acceso.administrador", "bancos.ver"], "catalogos", "list")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "fondos.ver"], "catalogos", "list")).toBe(true);
  });

  it("permite facturacion solo con acceso.administrador y algun permiso de un hijo", () => {
    expect(canAccessResource(["acceso.administrador", "edificios.ver"], "facturacion", "list")).toBe(false);
    expect(canAccessResource(["timbrados.ver"], "facturacion", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "timbrados.ver"], "facturacion", "list")).toBe(true);
  });

  it("permite cuentas-por-cobrar solo con acceso.administrador y su permiso propio, sin reusar cobros ni cuenta corriente", () => {
    expect(canAccessResource(["acceso.administrador", "cuentas_por_cobrar.ver"], "cuentas-por-cobrar", "list")).toBe(true);
    expect(canAccessResource(["cuentas_por_cobrar.ver"], "cuentas-por-cobrar", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "cobros.ver", "cuenta_corriente.ver"], "cuentas-por-cobrar", "list")).toBe(false);
  });

  it("permite cuentas-por-pagar solo con acceso.administrador y su permiso propio, sin reusar pagos ni cuenta corriente ni el de cuentas por cobrar", () => {
    expect(canAccessResource(["acceso.administrador", "cuentas_por_pagar.ver"], "cuentas-por-pagar", "list")).toBe(true);
    expect(canAccessResource(["cuentas_por_pagar.ver"], "cuentas-por-pagar", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "pagos.ver", "cuenta_corriente.ver"], "cuentas-por-pagar", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "cuentas_por_cobrar.ver"], "cuentas-por-pagar", "list")).toBe(false);
  });

  it("permite ingresos-egresos solo con acceso.administrador y su permiso propio, sin reusar cobros ni pagos ni otros reportes", () => {
    expect(canAccessResource(["acceso.administrador", "ingresos_egresos.ver"], "ingresos-egresos", "list")).toBe(true);
    expect(canAccessResource(["ingresos_egresos.ver"], "ingresos-egresos", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "cobros.ver", "pagos.ver"], "ingresos-egresos", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "cuentas_por_cobrar.ver", "cuentas_por_pagar.ver"], "ingresos-egresos", "list")).toBe(false);
  });

  it("permite el agrupador reportes solo con acceso.administrador y el permiso de algun reporte", () => {
    expect(canAccessResource(["acceso.administrador", "cobros.ver"], "reportes", "list")).toBe(false);
    expect(canAccessResource(["cuentas_por_cobrar.ver"], "reportes", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador", "cuentas_por_cobrar.ver"], "reportes", "list")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "cuentas_por_pagar.ver"], "reportes", "list")).toBe(true);
    expect(canAccessResource(["acceso.administrador", "ingresos_egresos.ver"], "reportes", "list")).toBe(true);
  });

  it("un resource de la seccion propietario pide el acceso de esa seccion, no el de administrador", () => {
    expect(canAccessResource(["gastos.aprobar_propio", "acceso.propietario"], "propietario/gastos", "list")).toBe(
      true,
    );
    expect(canAccessResource(["gastos.aprobar_propio", "acceso.administrador"], "propietario/gastos", "list")).toBe(
      false,
    );
    expect(canAccessResource(["acceso.propietario"], "propietario/gastos", "list")).toBe(false);
  });

  it("el inicio, la cuenta, las rendiciones, las facturas y las transferencias del portal son de la seccion propietario", () => {
    for (const resource of ["propietario/inicio", "propietario/cuenta", "propietario/rendiciones", "propietario/facturas-venta", "propietario/transferencias"]) {
      expect(canAccessResource(["cuenta_corriente.ver_propia", "acceso.propietario"], resource, "list")).toBe(true);
      expect(canAccessResource(["cuenta_corriente.ver_propia", "acceso.administrador"], resource, "list")).toBe(false);
      expect(canAccessResource(["acceso.propietario"], resource, "list")).toBe(false);
    }
  });

  it("Mis unidades es de la seccion propietario y pide unidades.ver_propias", () => {
    expect(canAccessResource(["unidades.ver_propias", "acceso.propietario"], "propietario/unidades", "list")).toBe(true);
    expect(canAccessResource(["unidades.ver_propias", "acceso.administrador"], "propietario/unidades", "list")).toBe(false);
    expect(canAccessResource(["acceso.propietario"], "propietario/unidades", "list")).toBe(false);
  });

  it("Mis contratos es de la seccion propietario y pide contratos_alquiler.ver_propios", () => {
    expect(canAccessResource(["contratos_alquiler.ver_propios", "acceso.propietario"], "propietario/contratos", "list")).toBe(true);
    expect(canAccessResource(["contratos_alquiler.ver_propios", "acceso.administrador"], "propietario/contratos", "list")).toBe(false);
    expect(canAccessResource(["acceso.propietario"], "propietario/contratos", "list")).toBe(false);
  });

  it("Mi deuda, Mis facturas y Mis contratos son de la seccion inquilino y piden su permiso propio", () => {
    const pantallas = [
      { resource: "inquilino/deuda", permiso: "cargos.ver_propios" },
      { resource: "inquilino/facturas-venta", permiso: "facturas.ver_propias" },
      { resource: "inquilino/contratos", permiso: "contratos_alquiler.ver_propios" },
    ];

    for (const { resource, permiso } of pantallas) {
      expect(canAccessResource([permiso, "acceso.inquilino"], resource, "list")).toBe(true);
      expect(canAccessResource([permiso, "acceso.propietario"], resource, "list")).toBe(false);
      expect(canAccessResource(["acceso.inquilino"], resource, "list")).toBe(false);
    }
  });

  it("las solicitudes de transferencia son del panel interno y piden poder ver las rendiciones", () => {
    expect(canAccessResource(["rendiciones.ver", "acceso.administrador"], "solicitudes-transferencia", "list")).toBe(true);
    expect(canAccessResource(["rendiciones.ver", "acceso.propietario"], "solicitudes-transferencia", "list")).toBe(false);
    expect(canAccessResource(["acceso.administrador"], "solicitudes-transferencia", "list")).toBe(false);
  });
});
