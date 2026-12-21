import { Controller } from '../controllers/interfaces';
import Knex from 'knex';
import Postgres from '../services/postgres';
import { FilterPresets, GetQueryFilter, Join } from '../shared/interface';
import { ExitMiddleware, Middleware, Request } from './express';

export interface ICrud {
  method: 'get' | 'post' | 'put' | 'delete' | 'patch';
  path: string;
  controller: Controller;
  middleware?: Middleware[];
  exitMiddleware?: ExitMiddleware[];
}

interface CrudParams {
  /** Table name which also serves as REST API resource name in path */
  resource: string;
  /** Postgres table name override */
  table?: string;
  /** Override path to access endpoint */
  pathOverride?: string;
  /** Override method to access endpoint */
  methodOverride?: ICrud['method'];
  /** Middleware to run before CRUD controller */
  middleware?: Middleware[];
  /** Middleware to run after CRUD controller returns response */
  exitMiddleware?: ExitMiddleware[];
  /** A function that is called to transform your error response data */
  processErrorResponse?: (err: Error) => Error;
}

export type ICreate = CrudParams & {
  /** Parameters in request body */
  params: Record<
    string,
    'string' | 'number' | 'boolean' | '@updatedAt' | 'json'
  >;
  /** Response message */
  message: string;
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
};

export type IUpdateById = CrudParams & {
  /** Parameters in request body */
  params: Record<string, 'replace' | 'inc' | 'dec' | '@updatedAt'>;
  /** Response message */
  message: string;
  /** column to run filter by id on */
  idField?: string;
  /** Filter builder for WHERE clause */
  filter?: GetQueryFilter;
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
};

export type IUpdate = CrudParams & {
  /** Parameters in request body */
  params: Record<string, 'replace' | 'inc' | 'dec' | '@updatedAt'>;
  /** Response message */
  message: string;
  /** Filter builder for WHERE clause */
  filter: GetQueryFilter;
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
};

export type IUpsertById = CrudParams & {
  /** Parameters in request body */
  params: Record<string, 'replace' | 'inc' | 'dec' | '@updatedAt'>;
  /** Response message */
  message: string;
  /** column to run filter by id on */
  idField: string;
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
  /** Whether to do nothing (fetch existing) on conflict. Defaults to false (update on conflict) */
  doNothingOnConflict?: boolean;
};

export type IUpsert = CrudParams & {
  /** Parameters in request body */
  params: Record<string, 'replace' | 'inc' | 'dec' | '@updatedAt'>;
  /** Response message */
  message: string;
  /** column to use to determine conflict */
  conflictTarget: string[];
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
  /** Whether to do nothing (fetch existing) on conflict. Defaults to false (update on conflict) */
  doNothingOnConflict?: boolean;
};

export type IGet = CrudParams & {
  /** Fields to return in the response object */
  fields: string[];
  /** Filter builder for WHERE clause */
  filter?: GetQueryFilter;
  format?: {
    sort: 'ASC' | 'DESC';
    /** column to sort by */
    sortField: string;
  };
  /** Join configurations for related tables */
  joins?: Join[];
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
  /** Whether to error on not found (default: true) */
  shouldErrorOnNotFound?: boolean;
  /** Named filter presets supporting OR/AND logic via ?preset= query param */
  filterPresets?: FilterPresets;
  /** Serve cursor-based (keyset) pagination via ?cursor= instead of ?page= offset pagination */
  cursorPagination?: boolean;
};

export type IGetById = CrudParams & {
  /** Fields to return in the response object */
  fields: string[];
  /** column to run filter by id on */
  idField?: string;
  /** Filter builder for WHERE clause */
  filter?: GetQueryFilter;
  /** Join configurations for related tables */
  joins?: Join[];
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
  /** Whether to error on not found (default: true) */
  shouldErrorOnNotFound?: boolean;
};

export type IDeleteById = CrudParams & {
  /** Response message */
  message: string;
  /** column to run filter by id on */
  idField?: string;
  /** Filter builder for WHERE clause */
  filter?: GetQueryFilter;
};

export type IDelete = CrudParams & {
  /** Response message */
  message: string;
  /** Filter builder for WHERE clause */
  filter?: GetQueryFilter;
};

export type IQuery = Omit<CrudParams, 'table'> & {
  /** A function that returns a knex query */
  query: (knex: Knex.Knex, req: Request) => Knex.Knex.QueryBuilder;
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
};

interface ControllerParams {
  db: Postgres;
  resource: string;
  processErrorResponse?: (err: Error) => Error;
  /** A function that is called to transform your response data */
  processResponseData?: (data: any, req: Request) => any;
}

export interface GetByQueryControllerParams extends ControllerParams {
  fields: string[];
  filterQuery?: GetQueryFilter;
  format?: {
    sort: 'ASC' | 'DESC';
    sortField: string;
  };
  joins?: Join[];
  shouldErrorOnNotFound?: boolean;
  /** Named filter presets supporting OR/AND logic via ?preset= query param */
  filterPresets?: FilterPresets;
  /** Serve cursor-based (keyset) pagination via ?cursor= instead of ?page= offset pagination */
  cursorPagination?: boolean;
}

export interface GetByIdControllerParams extends ControllerParams {
  fields: string[];
  idField?: string;
  filterQuery?: GetQueryFilter;
  joins?: Join[];
  shouldErrorOnNotFound?: boolean;
}

export interface CreateControllerParams extends ControllerParams {
  params: ICreate['params'];
  message: string;
}

export type IBulkCreate = CrudParams & {
  /** Parameters in request body */
  params: Record<
    string,
    'string' | 'number' | 'boolean' | '@updatedAt' | 'json'
  >;
  /** Response message */
  message?: string;
  /** A function that is called to transform your response data */
  processResponseData?: (
    data: { ids: (string | number)[] },
    req: Request
  ) => Promise<Record<string, unknown>> | Record<string, unknown>;
};

export interface BulkCreateControllerParams extends ControllerParams {
  params: IBulkCreate['params'];
  message?: string;
}

export interface UpdateByIdControllerParams extends ControllerParams {
  params: IUpdateById['params'];
  message: string;
  idField?: string;
  filterQuery?: GetQueryFilter;
}

export interface UpdateControllerParams extends ControllerParams {
  params: IUpdateById['params'];
  message: string;
  filterQuery?: GetQueryFilter;
}

export interface UpsertByIdControllerParams extends ControllerParams {
  params: IUpdateById['params'];
  message: string;
  idField: string;
  doNothingOnConflict?: boolean;
}

export interface UpsertControllerParams extends ControllerParams {
  params: IUpdateById['params'];
  message: string;
  conflictTarget: string[];
  doNothingOnConflict?: boolean;
}

export interface DeleteByIdControllerParams
  extends Omit<ControllerParams, 'processResponseData'> {
  message: string;
  idField?: string;
  filterQuery?: GetQueryFilter;
}

export interface DeleteControllerParams
  extends Omit<ControllerParams, 'processResponseData'> {
  message: string;
  filterQuery?: GetQueryFilter;
}

export type QueryControllerParams = Omit<ControllerParams, 'resource'> & {
  query: (knex: Knex.Knex, req: Request) => Knex.Knex.QueryBuilder;
};
