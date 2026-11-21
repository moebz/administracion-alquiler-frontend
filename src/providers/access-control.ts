import type { AccessControlProvider } from "@refinedev/core";
import { authProvider } from "./auth";
import { accessPermission, type Section } from "./sections";

// Resources cuyo nombre de permiso no matchea 1 a 1 con el nombre del resource.
const RESOURCE_ALIAS: Record<string, string> = {
  "personas-todos": "personas",
  users: "usuarios",
  "contratos-alquiler": "contratos_alquiler",
  "tipos-identificacion": "tipos_identificacion",
  "tipos-relacion": "tipos_relacion",
  "medios-pago": "medios_pago",
  "edificios-todos": "edificios",
  "proveedores-todos": "proveedores",
  "pagos-proveedor": "pagos",
  "puntos-expedicion": "puntos_expedicion",
  "cuentas-corrientes": "cuenta_corriente",
  // Las solicitudes de transferencia se ven con el permiso de ver las rendiciones.
  "solicitudes-transferencia": "rendiciones",
  "cuentas-por-cobrar": "cuentas_por_cobrar",
  "cuentas-por-pagar": "cuentas_por_pagar",
  "ingresos-egresos": "ingresos_egresos",
};

// roles y las pantallas propias de la sección propietario se gatean con un
// único permiso sin importar la acción. `catalogos` es un resource agrupador
// puro (sin list/create/edit propio, ver App.tsx): todos sus hijos ya piden
// acceso.administrador indirectamente (bancos.ver, etc. exigen también
// acceso.administrador vía RESOURCE_SECTION), pero el nodo padre en sí no
// tenía ningún permiso asociado — quedaba visible en el menú para cualquier
// sección (ver "resources agrupadores" más abajo). Se lo ata acá
// explícitamente para que no aparezca fuera de /administrador.
const FIXED_PERMISSION: Record<string, string> = {
  roles: "roles.administrar",
  catalogos: "acceso.administrador",
  facturacion: "acceso.administrador",
  reportes: "acceso.administrador",
  "propietario/gastos": "gastos.aprobar_propio",
  "propietario/inicio": "cuenta_corriente.ver_propia",
  "propietario/cuenta": "cuenta_corriente.ver_propia",
  "propietario/rendiciones": "cuenta_corriente.ver_propia",
  "propietario/facturas-venta": "cuenta_corriente.ver_propia",
  "propietario/transferencias": "cuenta_corriente.ver_propia",
  "propietario/unidades": "unidades.ver_propias",
  "propietario/contratos": "contratos_alquiler.ver_propios",
  "inquilino/deuda": "cargos.ver_propios",
  "inquilino/facturas-venta": "facturas.ver_propias",
  "inquilino/contratos": "contratos_alquiler.ver_propios",
};

// Resources con `meta.parent: "catalogos"` en App.tsx. ThemedSider (ver
// @refinedev/antd) solo chequea el permiso del propio nodo padre al decidir
// si renderiza el SubMenu — no mira si algún hijo es visible — así que sin
// este chequeo extra un rol con acceso.administrador pero sin ningún permiso
// de catálogo (ej. bancos.ver, fondos.ver) ve "Catálogos" en el menú con el
// submenú vacío al desplegarlo.
const CATALOGOS_CHILDREN = ["bancos", "fondos", "medios-pago", "conceptos", "tipos-identificacion", "tipos-relacion", "ciudades"];

// Mismo criterio que CATALOGOS_CHILDREN, para el agrupador "Facturación".
const FACTURACION_CHILDREN = ["establecimientos", "puntos-expedicion", "timbrados", "empresa"];

// Mismo criterio, para el agrupador "Reportes".
const REPORTES_CHILDREN = ["cuentas-por-cobrar", "cuentas-por-pagar", "ingresos-egresos"];

const GROUP_CHILDREN: Record<string, string[]> = {
  catalogos: CATALOGOS_CHILDREN,
  facturacion: FACTURACION_CHILDREN,
  reportes: REPORTES_CHILDREN,
};

// Sección a la que pertenece cada resource, para el chequeo de acceso.accion
// de abajo. Default "administrador": hoy todo resource con permiso propio
// vive ahí, salvo el que se declare acá explícitamente.
const RESOURCE_SECTION: Record<string, Section> = {
  "propietario/gastos": "propietario",
  "propietario/inicio": "propietario",
  "propietario/cuenta": "propietario",
  "propietario/rendiciones": "propietario",
  "propietario/facturas-venta": "propietario",
  "propietario/transferencias": "propietario",
  "propietario/unidades": "propietario",
  "propietario/contratos": "propietario",
  "inquilino/deuda": "inquilino",
  "inquilino/facturas-venta": "inquilino",
  "inquilino/contratos": "inquilino",
};

const ACTION_SUFFIX: Record<string, string> = {
  list: ".ver",
  show: ".ver",
  create: ".crear",
  edit: ".editar",
  delete: ".gestionar_estado",
};

// gastos no sigue el patrón crear/editar/gestionar_estado: un único permiso
// (`gastos.solicitar`) gatea tanto el alta como la edición, y aprobar/rechazar
// son acciones propias (botones del listado, no pasan por este mecanismo).
const RESOURCE_ACTION_SUFFIX: Record<string, Record<string, string>> = {
  gastos: { create: ".solicitar", edit: ".solicitar" },
  // timbrados: un único permiso (`administrar`) gatea alta, edición y activar/desactivar.
  timbrados: { create: ".administrar", edit: ".administrar", delete: ".administrar" },
  // empresa: un único permiso (`editar`) gatea ver y editar los datos; la pantalla es solo un form, sin alta ni baja.
  empresa: { list: ".editar" },
};

// Permiso que también abre una acción de un resource, además del propio. La factura del propietario se abre desde su
// cuenta corriente, así que `compras/show` alcanza con poder ver las rendiciones (igual que `GET /compras/{id}`).
const ALTERNATIVE_PERMISSION: Record<string, Record<string, string>> = {
  compras: { show: "rendiciones.ver" },
};

const RESOURCES_WITH_PERMISSIONS = new Set([
  "personas",
  "personas-todos",
  "users",
  "edificios",
  "edificios-todos",
  "bloques",
  "unidades",
  "bancos",
  "fondos",
  "comodidades",
  "proveedores",
  "proveedores-todos",
  "rubros",
  "contratos-alquiler",
  "medios-pago",
  "conceptos",
  "tipos-identificacion",
  "tipos-relacion",
  "ciudades",
  "gastos",
  "cargos",
  "compras",
  "pagos-proveedor",
  "cobros",
  "cuentas-corrientes",
  "rendiciones",
  "solicitudes-transferencia",
  "cuentas-por-cobrar",
  "cuentas-por-pagar",
  "ingresos-egresos",
  "establecimientos",
  "puntos-expedicion",
  "timbrados",
  "empresa",
]);

/** null = acceso permitido sin chequeo (resources desconocidos, o agrupadores sin entrada en FIXED_PERMISSION). */
export const requiredPermission = (resource: string, action: string): string | null => {
  if (FIXED_PERMISSION[resource]) {
    return FIXED_PERMISSION[resource];
  }

  if (!RESOURCES_WITH_PERMISSIONS.has(resource)) {
    return null;
  }

  const suffix = RESOURCE_ACTION_SUFFIX[resource]?.[action] ?? ACTION_SUFFIX[action];
  if (!suffix) {
    return null;
  }

  return (RESOURCE_ALIAS[resource] ?? resource) + suffix;
};

// Un resource con permiso propio además necesita el acceso de la sección
// donde vive (RESOURCE_SECTION, default "administrador") — sin esto, un rol
// con ej. `edificios.ver` pero sin `acceso.administrador` vería el link en
// el menú aunque SectionRoute lo rebote al entrar.
export const canAccessResource = (permissions: string[], resource: string, action: string): boolean => {
  // Ver comentario de CATALOGOS_CHILDREN: además del permiso fijo del nodo
  // padre, exigimos que al menos un hijo sea accesible.
  const children = GROUP_CHILDREN[resource];
  if (children) {
    return (
      permissions.includes(accessPermission("administrador")) &&
      children.some((child) => canAccessResource(permissions, child, "list"))
    );
  }

  const permission = requiredPermission(resource, action);
  if (!permission) {
    return true;
  }

  const section = RESOURCE_SECTION[resource] ?? "administrador";
  const alternative = ALTERNATIVE_PERMISSION[resource]?.[action];
  const hasPermission = permissions.includes(permission) || (alternative !== undefined && permissions.includes(alternative));
  return hasPermission && permissions.includes(accessPermission(section));
};

export const accessControlProvider: AccessControlProvider = {
  can: async ({ resource, action }) => {
    if (!resource) {
      return { can: true };
    }

    const permissions = ((await authProvider.getPermissions?.()) ?? []) as string[];
    return { can: canAccessResource(permissions, resource, action) };
  },
};
