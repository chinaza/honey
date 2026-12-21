import { Knex } from 'knex';
import { Filter, FilterParam, UpdateOpParam, Join } from '../shared/interface';
import {
  ResolvedAndGroup,
  ResolvedLeaf,
  ResolvedNode,
  ResolvedOrGroup
} from './formatter';
import { getKnex } from './db';
import { CursorValue, InvalidCursorError } from './cursor';

export const NESTED_DELIMITER = '__hj__';

export const nestResults = (
  results: Record<string, any>[],
  joins: Join[] = []
) => {
  if (!joins.length || !results.length) return results;

  const nestedResults: any[] = [];
  const mainTableFields = Object.keys(results[0]).filter(
    (key) => !key.includes(NESTED_DELIMITER)
  );

  const groups = new Map<string, any>();

  results.forEach((row) => {
    // Generate a unique key for the main record based on non-nested fields
    const key = mainTableFields.map((f) => row[f]).join('|');

    if (!groups.has(key)) {
      const mainRecord: any = {};
      mainTableFields.forEach((f) => {
        mainRecord[f] = row[f];
      });

      // Initialize nested arrays for each join
      joins.forEach((join) => {
        const joinKey = join.alias || join.table;
        mainRecord[joinKey] = [];
      });

      groups.set(key, mainRecord);
      nestedResults.push(mainRecord);
    }

    const mainRecord = groups.get(key);

    joins.forEach((join) => {
      const joinKey = join.alias || join.table;
      const nestedObject: any = {};
      let hasValue = false;

      Object.keys(row).forEach((k) => {
        if (k.startsWith(`${joinKey}${NESTED_DELIMITER}`)) {
          const fieldName = k.split(NESTED_DELIMITER)[1];
          nestedObject[fieldName] = row[k];
          if (row[k] !== null) hasValue = true;
        }
      });

      if (hasValue) {
        // Check if this specific nested object already exists in the array
        const alreadyExists = mainRecord[joinKey].some((item: any) => {
          return Object.keys(nestedObject).every(
            (k) => item[k] === nestedObject[k]
          );
        });

        if (!alreadyExists) {
          mainRecord[joinKey].push(nestedObject);
        }
      }
    });
  });

  return nestedResults;
};

// ── Preset condition group helpers (additive — applyFilter unchanged) ────────

/**
 * Returns true if a ResolvedNode is an AND group.
 */
function isResolvedAndGroup(node: ResolvedNode): node is ResolvedAndGroup {
  return '$and' in node;
}

/**
 * Recursively applies a single ResolvedNode to a knex builder.
 * AND groups are applied as nested `.where()` calls; leaves are plain conditions.
 */
function applyConditionGroup(
  builder: Knex.QueryBuilder,
  node: ResolvedNode
): void {
  if (isResolvedAndGroup(node)) {
    builder.where((andBuilder) => {
      node.$and.forEach((child) => applyConditionGroup(andBuilder, child));
    });
  } else {
    const leaf = node as ResolvedLeaf;
    if (['like', 'not like'].includes(leaf.operator)) {
      builder.where(
        leaf.field,
        leaf.operator === 'like' ? 'ilike' : 'not ilike',
        `%${leaf.value}%`
      );
    } else if (leaf.operator === 'is null') {
      builder.whereNull(leaf.field);
    } else if (leaf.operator === 'is not null') {
      builder.whereNotNull(leaf.field);
    } else {
      builder.where(leaf.field, leaf.operator, leaf.value as any);
    }
  }
}

/**
 * Applies a resolved OR group (produced by resolveFilterPreset) to a knex
 * query builder as a single AND-ed WHERE clause containing OR branches.
 */
export const applyResolvedOrGroup = (
  query: Knex.QueryBuilder,
  orGroup: ResolvedOrGroup
): Knex.QueryBuilder => {
  query.where((outerBuilder) => {
    orGroup.$or.forEach((branch, index) => {
      if (index === 0) {
        applyConditionGroup(outerBuilder, branch);
      } else {
        outerBuilder.orWhere((branchBuilder) => {
          applyConditionGroup(branchBuilder, branch);
        });
      }
    });
  });
  return query;
};

// ─────────────────────────────────────────────────────────────────────────────

export const applyFilter = (query: Knex.QueryBuilder, filter: Filter = {}) => {
  Object.entries(filter).forEach(([field, data]) => {
    if (field === '$or') {
      query.where((builder) => {
        Object.entries(data).forEach(([orField, orData], index) => {
          const method = index === 0 ? 'where' : 'orWhere';
          const orParam = orData as FilterParam;

          if (orParam.operator === 'is null') {
            builder[`${method}Null`](orField);
          } else if (orParam.operator === 'is not null') {
            builder[`${method}NotNull`](orField);
          } else if (['like', 'not like'].includes(orParam.operator)) {
            builder[method](orField, 'ilike', `%${orParam.value}%`);
          } else {
            builder[method](orField, orParam.operator, orParam.value);
          }
        });
      });
    } else {
      const param = data as FilterParam;

      if (['like', 'not like'].includes(param.operator)) {
        query.where(
          field,
          param.operator === 'like' ? 'ilike' : 'not ilike',
          `%${param.value}%`
        );
      } else if (param.operator === 'is null') {
        query.whereNull(field);
      } else if (param.operator === 'is not null') {
        query.whereNotNull(field);
      } else {
        query.where(field, param.operator, param.value);
      }
    }
  });

  return query;
};

export const generateCreateQuery = (
  table: string,
  data:
    | Record<string, string | number | boolean | Date | Object>
    | Record<string, string | number | boolean | Date | Object>[]
) => {
  const knex = getKnex();
  const { sql: query, bindings: replacements } = knex(table)
    .insert(data)
    .returning('id')
    .toSQL();

  return { query, replacements };
};

/**
 * Maps requested fields to their SELECT expressions, aliasing dotted
 * `table.column` fields that reference a join so joined values come back
 * under a namespaced key (`table__hj__column`).
 */
export const formatSelectFields = (
  fields: string[],
  joins?: Join[]
): string[] =>
  fields.map((field) => {
    if (field.includes('.')) {
      const [tableName, fieldName] = field.split('.');
      // Check if the table is part of a join
      const join = joins?.find(
        (j) => j.table === tableName || j.alias === tableName
      );
      if (join) {
        return `${field} as ${tableName}${NESTED_DELIMITER}${fieldName}`;
      }
    }
    return field;
  });

/**
 * Applies join configurations to a knex query builder.
 */
export const applyJoins = (
  q: Knex.QueryBuilder,
  joins: Join[]
): Knex.QueryBuilder => {
  const knex = getKnex();
  joins.forEach((join) => {
    const joinTable = join.alias
      ? `${join.table} as ${join.alias}`
      : join.table;
    const joinType = join.type || 'inner';
    const operator = join.on.operator || '=';

    switch (joinType) {
      case 'left':
        q.leftJoin(joinTable, join.on.left, operator, join.on.right);
        break;
      case 'right':
        q.rightJoin(joinTable, join.on.left, operator, join.on.right);
        break;
      case 'full':
        q.fullOuterJoin(joinTable, join.on.left, operator, join.on.right);
        break;
      case 'cross':
        q.crossJoin(
          join.alias
            ? knex.raw('?? as ??', [join.table, join.alias])
            : knex.raw('??', [join.table])
        );
        break;
      case 'inner':
      default:
        q.innerJoin(joinTable, join.on.left, operator, join.on.right);
        break;
    }
  });
  return q;
};

export const generateReadQuery = (
  table: string,
  fields: string[],
  filter?: Filter,
  paginate?: { page: number; limit: number },
  format?: { sort: 'ASC' | 'DESC'; sortField: string },
  joins?: Join[],
  resolvedOrGroup?: ResolvedOrGroup
) => {
  const knex = getKnex();

  // Handle field aliasing for joins
  const formattedFields = formatSelectFields(fields, joins);

  let q = knex(table).select(formattedFields);

  // Add total count if pagination is needed
  if (paginate) {
    q = knex(table).select([
      ...formattedFields.map((field) => {
        // formattedFields entries are either plain strings (e.g. "users.id",
        // "users.firstName", or "bookings.scheduledAt as bookings__hj__scheduledAt")
        // or knex.raw objects. We must double-quote each identifier part so that
        // mixed-case column names (e.g. firstName, scheduledAt) are preserved and
        // not lowercased by PostgreSQL.
        if (typeof field !== 'string') {
          // Already a knex.raw object — use as-is
          return field;
        }
        const [actualField, alias] = field.split(' as ');
        // Quote each part of a dotted identifier (e.g. "table"."column")
        const quotedField = actualField.includes('.')
          ? knex.raw('??.??', actualField.split('.'))
          : knex.raw('??', [actualField]);
        if (alias) {
          // Has an explicit alias: emit  "table"."column" as "alias"
          return knex.raw(`${quotedField.toSQL().sql} as ??`, [
            ...quotedField.toSQL().bindings,
            alias
          ]);
        }
        // No alias: just emit the properly-quoted column reference
        return quotedField;
      }),
      knex.raw('count(*) OVER() AS honey_total_count')
    ]);
  }

  // Apply joins
  if (joins && joins.length > 0) {
    applyJoins(q, joins);
  }

  // Apply filters
  if (filter) {
    q = applyFilter(q, filter);
  }

  // Apply resolved preset OR group (additive — only when a preset is active)
  if (resolvedOrGroup) {
    q = applyResolvedOrGroup(q, resolvedOrGroup);
  }

  // Apply sorting
  if (format?.sort && format.sortField) {
    q.orderBy(format.sortField, format.sort);
  }

  // Apply pagination
  if (paginate) {
    q.limit(paginate.limit).offset(paginate.limit * (paginate.page - 1));
  }

  const { sql: query, bindings: replacements } = q.toSQL();

  return { query, replacements };
};

export interface KeysetQuery {
  /** Decoded cursor key values in ORDER BY order; omit for the first page */
  cursorValues?: CursorValue[];
  /** Page size; one extra row is fetched to detect whether more pages exist */
  limit: number;
}

/**
 * Builds a keyset (cursor) paginated read query.
 *
 * Unlike generateReadQuery this never emits OFFSET or COUNT(*): the position
 * is expressed as a WHERE predicate over the sort key of the last returned
 * row, which keeps deep pages fast. One extra row (limit + 1) is selected so
 * the caller can detect whether more pages exist.
 *
 * Keyset pagination requires a deterministic order. The configured format
 * wins; otherwise the query falls back to `id ASC`. When the sort column is
 * not the id itself, the main table's id is appended as a tie-breaker so
 * rows sharing a sort value cannot be skipped or duplicated across pages.
 */
export const generateKeysetReadQuery = (
  table: string,
  fields: string[],
  keyset: KeysetQuery,
  format?: { sort: 'ASC' | 'DESC'; sortField: string },
  filter?: Filter,
  joins?: Join[],
  resolvedOrGroup?: ResolvedOrGroup
) => {
  const knex = getKnex();

  // Keyset pagination needs a deterministic order. The configured format
  // wins; otherwise fall back to a deterministic id ASC.
  const sortField = format?.sortField || 'id';
  const sort = format?.sort || 'ASC';

  const sortTable = sortField.includes('.') ? sortField.split('.')[0] : '';
  const sortName = sortField.includes('.')
    ? sortField.split('.')[1]
    : sortField;
  const sortJoin = sortTable
    ? joins?.find((j) => j.table === sortTable || j.alias === sortTable)
    : undefined;
  // Row key under which the sort column's value comes back: dotted fields
  // referencing a join are aliased like selected join fields; anything else
  // keeps the column name.
  const sortKeyColumn = sortTable
    ? sortJoin
      ? `${sortTable}${NESTED_DELIMITER}${sortName}`
      : sortName
    : sortField;
  // The tie-breaker is only needed when the sort column is not the id itself.
  const sortsById =
    (!sortTable && sortField === 'id') ||
    (sortTable === table && sortName === 'id');
  const hasTieBreaker = !sortsById;
  // The main table's id, qualified to avoid SQL ambiguity when joins bring
  // in their own id column.
  const idColumnRef = `${table}.id`;

  const compareOp = sort === 'ASC' ? '>' : '<';

  // SELECT list: requested fields plus any internally needed key columns.
  const select: (string | Knex.Raw)[] = [...formatSelectFields(fields, joins)];
  const keyColumns: string[] = [sortKeyColumn];
  const internalColumns: string[] = [];

  // The sort column must be selected for cursor derivation, even when the
  // caller did not request it in `fields`.
  if (!fields.includes(sortField)) {
    select.push(
      sortTable && sortJoin ? `${sortField} as ${sortKeyColumn}` : sortField
    );
    internalColumns.push(sortKeyColumn);
  }

  if (hasTieBreaker) {
    keyColumns.push('id');
    if (!fields.includes('id')) {
      // Qualified with the table name to avoid SQL ambiguity when joins
      // bring in their own id column (dotted ?? binding renders as
      // "table"."id").
      select.push(knex.raw('?? as ??', [`${table}.id`, 'id']));
      internalColumns.push('id');
    }
  }

  let q = knex(table).select(select);

  // Apply joins
  if (joins && joins.length > 0) {
    applyJoins(q, joins);
  }

  // Apply filters
  if (filter) {
    q = applyFilter(q, filter);
  }

  // Apply resolved preset OR group (additive — only when a preset is active)
  if (resolvedOrGroup) {
    q = applyResolvedOrGroup(q, resolvedOrGroup);
  }

  // Deterministic order: the sort column, then the id tie-breaker.
  const sortRef = sortsById ? idColumnRef : sortField;
  q.orderBy(sortRef, sort);
  if (hasTieBreaker) {
    q.orderBy(idColumnRef, sort);
  }

  // Keyset predicate over the decoded cursor, fully parameterized.
  const { cursorValues } = keyset;
  if (cursorValues) {
    const expectedLength = hasTieBreaker ? 2 : 1;
    if (cursorValues.length !== expectedLength) {
      throw new InvalidCursorError();
    }
    const [cursorSortValue, cursorIdValue] = cursorValues;
    if (hasTieBreaker) {
      q.where((qb) => {
        qb.where(sortField, compareOp, cursorSortValue).orWhere((w) =>
          w
            .where(sortField, '=', cursorSortValue)
            .where(idColumnRef, compareOp, cursorIdValue)
        );
      });
    } else {
      // Sorting by id: the key tuple carries the id as its first value.
      q.where(idColumnRef, compareOp, cursorSortValue);
    }
  }

  // One extra row so the caller can detect whether more pages exist.
  q.limit(keyset.limit + 1);

  const { sql: query, bindings: replacements } = q.toSQL();

  return { query, replacements, keyColumns, internalColumns };
};
export const generateUpdateQuery = (
  table: string,
  data: UpdateOpParam,
  filter?: Filter
) => {
  const knex = getKnex();
  let q = knex(table);

  // Build the update object
  const updateData: Record<string, Knex.Raw> = {};

  Object.entries(data).forEach(([field, fieldData]) => {
    const param = fieldData as any;

    if (param.operator === 'inc') {
      updateData[field] = knex.raw('?? + ?', [field, param.value]);
    } else if (param.operator === 'dec') {
      updateData[field] = knex.raw('?? - ?', [field, param.value]);
    } else {
      updateData[field] = param.value;
    }
  });

  // Apply filter conditions
  if (filter) {
    q = applyFilter(q, filter);
  }

  const { sql: query, bindings: replacements } = q
    .update(updateData)
    .returning('*')
    .toSQL();
  console.log(query, replacements);
  return { query, replacements };
};
export const generateDeleteQuery = (table: string, filter?: Filter) => {
  const knex = getKnex();
  let q = knex(table);

  if (filter) {
    q = applyFilter(q, filter);
  }

  const { sql: query, bindings: replacements } = q.delete().toSQL();
  return { query, replacements };
};

export const generateUpsertQuery = (
  table: string,
  data: UpdateOpParam,
  conflictTarget: string[],
  doNothingOnConflict = false
) => {
  const knex = getKnex();

  // Prepare insert data
  const insertData: Record<string, UpdateOpParam[string]['value']> = {};
  Object.entries(data).forEach(([field, fieldData]) => {
    insertData[field] = fieldData.value;
  });

  // Prepare update data for conflict resolution
  const updateData: Record<string, Knex.Raw | UpdateOpParam[string]['value']> =
    {};

  if (doNothingOnConflict) {
    // Dummy update to force returning the row
    // We update the first conflict target column to itself
    const conflictField = conflictTarget[0];
    updateData[conflictField] = knex.raw('??', [`${table}.${conflictField}`]);
  } else {
    Object.entries(data).forEach(([field, fieldData]) => {
      const param = fieldData;

      if (param.operator === 'inc') {
        updateData[field] = knex.raw('?? + ?', [
          `${table}.${field}`,
          param.value
        ]);
      } else if (param.operator === 'dec') {
        updateData[field] = knex.raw('?? - ?', [
          `${table}.${field}`,
          param.value
        ]);
      } else {
        updateData[field] = param.value;
      }
    });
  }

  const { sql: query, bindings: replacements } = knex(table)
    .insert(insertData)
    .onConflict(conflictTarget)
    .merge(updateData)
    .returning(['*', knex.raw('(xmax = 0) as is_insert')])
    .toSQL();

  return { query, replacements };
};
