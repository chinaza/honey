import config from '../config';
import {
  generateCreateQuery,
  generateDeleteQuery,
  generateKeysetReadQuery,
  generateReadQuery,
  generateUpdateQuery,
  generateUpsertQuery,
  nestResults,
  NESTED_DELIMITER
} from '../utils/postgres';
import { deriveCursor, CursorValue } from '../utils/cursor';
import { QueryTypes } from 'sequelize';
import { Filter, UpdateOpParam, Join } from '../shared/interface';
import { ResolvedOrGroup } from '../utils/formatter';

export default class Postgres {
  public async read(
    table: string,
    fields: string[],
    filter?: Filter,
    paginate?: { page: number; limit: number },
    format?: { sort: 'ASC' | 'DESC'; sortField: string },
    joins?: Join[],
    resolvedOrGroup?: ResolvedOrGroup
  ) {
    const { query, replacements } = generateReadQuery(
      table,
      fields,
      filter,
      paginate,
      format,
      joins,
      resolvedOrGroup
    );

    const result: any[] = await config.db.query(query, {
      type: QueryTypes.SELECT,
      raw: true,
      replacements: [...replacements]
    });

    if (joins?.length) {
      return nestResults(result, joins);
    }

    return result;
  }

  /**
   * Cursor-based (keyset) read. Fetches `limit + 1` rows to detect whether
   * more pages exist, derives the next cursor from the last raw row, nests
   * joined results, then strips internally selected key columns from the
   * output. The existing offset `read` is untouched.
   */
  public async readKeyset(
    table: string,
    fields: string[],
    keyset: { cursorValues?: CursorValue[]; limit: number },
    format?: { sort: 'ASC' | 'DESC'; sortField: string },
    filter?: Filter,
    joins?: Join[],
    resolvedOrGroup?: ResolvedOrGroup
  ): Promise<{
    data: Record<string, any>[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const { query, replacements, keyColumns, internalColumns } =
      generateKeysetReadQuery(
        table,
        fields,
        keyset,
        format,
        filter,
        joins,
        resolvedOrGroup
      );

    const result: any[] = await config.db.query(query, {
      type: QueryTypes.SELECT,
      raw: true,
      replacements: [...replacements]
    });

    // One extra row was fetched to detect more pages; trim it back.
    const hasMore = result.length > keyset.limit;
    const rows = hasMore ? result.slice(0, keyset.limit) : result;

    // Derive the cursor from the raw last row, before nesting or any user
    // transformation can change it. The final page carries no next cursor:
    // clients stop on hasMore === false.
    const nextCursor =
      hasMore && rows.length
        ? deriveCursor(rows[rows.length - 1], keyColumns)
        : null;

    // Alias key columns (internally selected joined sort fields) are
    // excluded from nestResults' grouping key, so they can be stripped from
    // the raw rows before nesting — after nesting they would already be
    // folded into nested objects and leak into the response.
    const stripBeforeNest = internalColumns.filter((column) =>
      column.includes(NESTED_DELIMITER)
    );
    if (stripBeforeNest.length) {
      rows.forEach((row) => {
        stripBeforeNest.forEach((column) => delete row[column]);
      });
    }

    // Main-table internal key columns are stripped AFTER nesting:
    // nestResults groups by all main-table columns present in the raw rows,
    // so stripping them earlier could merge distinct records that share all
    // user-facing field values.
    const stripAfterNest = internalColumns.filter(
      (column) => !column.includes(NESTED_DELIMITER)
    );

    const data: Record<string, any>[] = joins?.length
      ? nestResults(rows, joins)
      : rows;

    // Strip only internally selected key columns; user-selected ones stay.
    if (stripAfterNest.length) {
      data.forEach((record) => {
        stripAfterNest.forEach((column) => delete record[column]);
      });
    }

    return { data, nextCursor, hasMore };
  }

  public async query(query: string, replacements: any[]) {
    const result = await config.db.query(query, {
      type: QueryTypes.SELECT,
      raw: true,
      replacements: [...replacements]
    });
    return result;
  }

  public async create(
    table: string,
    data: Record<string, string | number | boolean | Date | Object>
  ) {
    const { query, replacements } = generateCreateQuery(table, data);

    const res: any = await config.db.query(query, {
      type: QueryTypes.INSERT,
      raw: true,
      replacements: [...replacements]
    });

    // inserted ids
    return res[0] as { id: string | number }[];
  }

  public async bulkCreate(
    table: string,
    data: Record<string, string | number | boolean | Date | Object>[]
  ) {
    const { query, replacements } = generateCreateQuery(table, data);

    const res: any = await config.db.query(query, {
      type: QueryTypes.INSERT,
      raw: true,
      replacements: [...replacements]
    });

    // inserted ids
    return res[0] as { id: string | number }[];
  }

  public async update(table: string, data: UpdateOpParam, filter?: Filter) {
    const { query, replacements } = generateUpdateQuery(table, data, filter);

    const result = await config.db.query(query, {
      type: QueryTypes.SELECT,
      raw: true,
      replacements: [...replacements]
    });
    return result;
  }

  public async delete(table: string, filter?: Filter) {
    const { query, replacements } = generateDeleteQuery(table, filter);

    await config.db.query(query, {
      type: QueryTypes.DELETE,
      raw: true,
      replacements: [...replacements]
    });
  }

  public async upsert(
    table: string,
    data: UpdateOpParam,
    conflictTarget: string[],
    doNothingOnConflict = false
  ) {
    const { query, replacements } = generateUpsertQuery(
      table,
      data,
      conflictTarget,
      doNothingOnConflict
    );

    const result = await config.db.query(query, {
      type: QueryTypes.SELECT,
      raw: true,
      replacements: [...replacements]
    });

    return result;
  }
}
