import { createDataProvider } from "@refinedev/rest";
import { createSimpleRestDataProvider } from "@refinedev/rest/simple-rest";
import type { CrudOperators, DataProvider, GetListParams, HttpError } from "@refinedev/core";
import type { Options as KyOptions } from "ky";
import { API_URL, TOKEN_KEY } from "./constants";

/**
 * `getList`/`getOne` de `createSimpleRestDataProvider` no chequean
 * `response.ok` (a diferencia de `create`/`update`/`deleteOne`, que sí) — con
 * un 4xx devuelven el body de error tal cual como si fuera data, y eso
 * después rompe `<Table dataSource={...}>` porque no es un array. Este hook
 * hace que esas respuestas también rechacen la promesa, como cualquier otro
 * método.
 */
const throwOnFailedGet = async (request: Request, _options: unknown, response: Response) => {
  if (request.method !== "GET" || response.ok) {
    return;
  }

  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as { message?: string } | null;

  const error: HttpError = {
    message: body?.message ?? "Ocurrió un error inesperado.",
    statusCode: response.status,
  };
  throw error;
};

const kyOptions: KyOptions = {
  // Sin reintentos de ky: un error tirado por `throwOnFailedGet` no es un
  // `HTTPError` y ky lo reintentaría como si fuera una falla de red. Los
  // reintentos de las consultas los decide React Query (`shouldRetryQuery`).
  retry: 0,
  hooks: {
    beforeRequest: [
      (request) => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) {
          request.headers.set("Authorization", `Bearer ${token}`);
        }
      },
    ],
    afterResponse: [throwOnFailedGet],
  },
};

/**
 * Devuelve el sufijo del operador de filtro tal como lo arma el simple-rest
 * de Refine (`_ne`, `_gte`, `_lte`, `_like`; vacío para `eq` y el resto).
 */
const getOperatorSuffix = (operator: CrudOperators): string => {
  if (operator === "ne" || operator === "gte" || operator === "lte") {
    return `_${operator}`;
  }
  if (operator === "contains") {
    return "_like";
  }
  return "";
};

/**
 * Opciones de `getList` iguales a las del simple-rest de Refine (filtros,
 * orden y `x-total-count`), salvo `buildPagination`: el simple-rest manda
 * siempre `_start`/`_end` sin mirar `pagination.mode`, y acá solo se mandan
 * con `mode: "server"` — con `"off"` o `"client"` el backend devuelve todo.
 * `@refinedev/rest` no exporta las options del simple-rest, por eso se
 * replican.
 */
const getListOptions = {
  async buildFilters(params: GetListParams) {
    const queryFilters: Record<string, unknown> = {};

    (params.filters ?? []).forEach((filter) => {
      // Los filtros condicionales (and/or) no tienen `field` y se ignoran.
      if (!("field" in filter)) {
        return;
      }
      if (filter.field === "q") {
        queryFilters.q = filter.value;
        return;
      }
      queryFilters[`${filter.field}${getOperatorSuffix(filter.operator)}`] = filter.value;
    });

    return queryFilters;
  },
  async buildSorters(params: GetListParams) {
    const sorters = params.sorters ?? [];
    if (!sorters.length) {
      return {};
    }

    return {
      _sort: sorters.map((sorter) => sorter.field).join(","),
      _order: sorters.map((sorter) => sorter.order).join(","),
    };
  },
  async buildPagination(params: GetListParams) {
    const { pagination } = params;
    // Sin paginación del lado del servidor no se manda nada.
    if (pagination?.mode !== "server") {
      return {};
    }

    const { currentPage = 1, pageSize = 10 } = pagination;
    return { _start: (currentPage - 1) * pageSize, _end: currentPage * pageSize };
  },
  async buildQueryParams(params: GetListParams) {
    // `this` es el objeto de options ya mergeado por `createDataProvider`.
    const self = this as unknown as typeof getListOptions;
    const filters = await self.buildFilters(params);
    const sorters = await self.buildSorters(params);
    const pagination = await self.buildPagination(params);

    return { ...filters, ...sorters, ...pagination };
  },
  async getTotalCount(response: Response) {
    return Number(response.headers.get("x-total-count") ?? 0);
  },
};

const simpleRest = createSimpleRestDataProvider({ apiURL: API_URL, kyOptions });

// Provider solo para `getList`, con el `buildPagination` propio. Las demás
// opciones salen de los defaults de `createDataProvider`.
const listProvider = createDataProvider(
  API_URL,
  // Cast: el tipo de options exige todos los métodos, pero se hace deep-merge con los defaults.
  { getList: getListOptions } as unknown as Parameters<typeof createDataProvider>[1],
  kyOptions,
);

export const { kyInstance } = simpleRest;

export const baseDataProvider: DataProvider = {
  ...simpleRest.dataProvider,
  getList: listProvider.dataProvider.getList,
};

/**
 * El `transformError` default de `createSimpleRestDataProvider` (create/
 * update/deleteOne) empaqueta la respuesta entera del backend como
 * `JSON.stringify({...body, variables, id})` dentro de `message` — sirve
 * para debug pero no para mostrarlo tal cual en una notificación (queda un
 * blob de JSON) ni en un campo de formulario. Acá se desarma ese blob para
 * devolver un `HttpError` "limpio": `message` legible para el toast de
 * notificación, y `errors` con la forma `{campo: string[]}` que ya manda
 * Laravel — `useForm` de `@refinedev/antd` lo mapea solo a cada campo del
 * formulario (ver ARQUITECTURA.md, "i18n / español").
 */
const cleanHttpError = (error: unknown): HttpError => {
  const fallback: HttpError = { message: "Ocurrió un error inesperado.", statusCode: 500 };
  const raw = error as Partial<HttpError> | undefined;

  if (typeof raw?.message !== "string") {
    return fallback;
  }

  try {
    const body = JSON.parse(raw.message) as { message?: string; errors?: HttpError["errors"] };
    return {
      message: body.message ?? fallback.message,
      statusCode: raw.statusCode ?? fallback.statusCode,
      errors: body.errors,
    };
  } catch {
    // El body no era JSON (ej. un error de red que nunca llegó a
    // `transformError`) — se muestra tal cual en vez de perderlo.
    return { message: raw.message, statusCode: raw.statusCode ?? fallback.statusCode };
  }
};

export const dataProvider: DataProvider = {
  ...baseDataProvider,
  create: async (params) => {
    try {
      return await baseDataProvider.create(params);
    } catch (error) {
      throw cleanHttpError(error);
    }
  },
  update: async (params) => {
    try {
      return await baseDataProvider.update(params);
    } catch (error) {
      throw cleanHttpError(error);
    }
  },
  deleteOne: async (params) => {
    try {
      return await baseDataProvider.deleteOne(params);
    } catch (error) {
      throw cleanHttpError(error);
    }
  },
};
