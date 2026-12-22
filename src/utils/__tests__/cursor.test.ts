import {
  encodeCursor,
  decodeCursor,
  deriveCursor,
  InvalidCursorError
} from '../cursor';

describe('cursor encode/decode', () => {
  it('round-trips key values', () => {
    const token = encodeCursor([21, '2024-01-21T00:00:00.000Z']);
    expect(typeof token).toBe('string');
    expect(decodeCursor(token)).toEqual([21, '2024-01-21T00:00:00.000Z']);
  });

  it('round-trips mixed value types', () => {
    const values = [1, 'two', true, 3.5];
    expect(decodeCursor(encodeCursor(values))).toEqual(values);
  });

  it('rejects garbage tokens', () => {
    expect(() => decodeCursor('not-a-cursor!')).toThrow(InvalidCursorError);
    expect(() => decodeCursor('!!!')).toThrow(InvalidCursorError);
  });

  it('rejects tokens that are valid JSON but not a non-empty array', () => {
    const objectToken = Buffer.from(JSON.stringify({ a: 1 })).toString(
      'base64url'
    );
    const emptyToken = Buffer.from(JSON.stringify([])).toString('base64url');
    expect(() => decodeCursor(objectToken)).toThrow(InvalidCursorError);
    expect(() => decodeCursor(emptyToken)).toThrow(InvalidCursorError);
  });

  it('rejects tokens carrying objects or nested arrays (tampered tokens)', () => {
    const nestedToken = Buffer.from(
      JSON.stringify([1, { evil: true }])
    ).toString('base64url');
    const arrayToken = Buffer.from(JSON.stringify([[1, 2]])).toString(
      'base64url'
    );
    expect(() => decodeCursor(nestedToken)).toThrow(InvalidCursorError);
    expect(() => decodeCursor(arrayToken)).toThrow(InvalidCursorError);
  });

  it('InvalidCursorError is an Error', () => {
    const err = new InvalidCursorError();
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('InvalidCursorError');
  });
});

describe('deriveCursor', () => {
  it('derives from bare column keys in ORDER BY order', () => {
    const row = { id: 5, created_at: '2024-01-21T00:00:00.000Z', title: 'x' };
    const token = deriveCursor(row, ['created_at', 'id']);
    expect(decodeCursor(token)).toEqual(['2024-01-21T00:00:00.000Z', 5]);
  });

  it('derives from aliased join keys', () => {
    const row = { users__hj__name: 'bob', id: 1 };
    const token = deriveCursor(row, ['users__hj__name', 'id']);
    expect(decodeCursor(token)).toEqual(['bob', 1]);
  });

  it('throws when a key column is missing from the row', () => {
    expect(() => deriveCursor({ id: 1 }, ['created_at', 'id'])).toThrow(
      /missing from result row/
    );
  });

  it('carries millisecond precision for Date key values (documented limitation)', () => {
    const row = {
      id: 1,
      created_at: new Date('2024-01-21T00:00:00.123999Z')
    };
    const token = deriveCursor(row, ['created_at', 'id']);
    // JS Dates carry millisecond precision: microseconds are lost in the
    // cursor round-trip. Documented in docs/guide/pagination.md.
    expect(decodeCursor(token)).toEqual(['2024-01-21T00:00:00.123Z', 1]);
  });
});
