/**
 * Helpers for cursor-based (keyset) pagination.
 *
 * A cursor is an opaque base64url token carrying the key values of the last
 * row of a page, in the same order as the query's ORDER BY clause:
 * [sortValue, id] for a non-id sort field, or [id] when sorting by id.
 *
 * Cursors are internal to HoneyJS: the format may change between versions,
 * so clients must treat them as opaque and never construct or parse them.
 */

import HttpError from './error';

export class InvalidCursorError extends HttpError {
  constructor(message = 'Invalid cursor') {
    super(message, 400);
    this.name = 'InvalidCursorError';
  }
}

/**
 * Value types that survive a JSON round-trip and are valid SQL bindings.
 * Cursors never carry objects or nested arrays.
 */
export type CursorValue = string | number | boolean | null;

const isCursorValue = (value: unknown): value is CursorValue =>
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean' ||
  value === null;

/** Encodes key values (in ORDER BY order) into an opaque cursor token. */
export const encodeCursor = (values: unknown[]): string =>
  Buffer.from(JSON.stringify(values), 'utf8').toString('base64url');

/**
 * Decodes a cursor token into its key values.
 * Throws InvalidCursorError for anything that is not a previously emitted token.
 */
export const decodeCursor = (cursor: string): CursorValue[] => {
  let values: unknown;
  try {
    values = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw new InvalidCursorError();
  }
  if (!Array.isArray(values) || values.length === 0) {
    throw new InvalidCursorError();
  }
  // Cursors are untrusted input: reject anything that is not a flat list of
  // scalar values before it reaches the query builder.
  if (!values.every(isCursorValue)) {
    throw new InvalidCursorError();
  }
  return values;
};

/**
 * Builds the next cursor from a raw result row. Pure: takes the row and the
 * row keys carrying the key values, in ORDER BY order (the keyColumns of the
 * keyset query builder).
 */
export const deriveCursor = (
  row: Record<string, any>,
  keyColumns: string[]
): string => {
  const values = keyColumns.map((column) => {
    if (!(column in row)) {
      throw new Error(`Cursor key column "${column}" missing from result row`);
    }
    return row[column];
  });
  return encodeCursor(values);
};
