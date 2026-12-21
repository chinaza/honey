import Postgres from '../postgres';
import Config from '../../config';
import { decodeCursor } from '../../utils/cursor';
import { Join } from '../../shared/interface';

describe('Postgres.readKeyset', () => {
  let postgres: Postgres;
  let queryMock: jest.Mock;

  beforeEach(() => {
    postgres = new Postgres();
    queryMock = jest.fn();
    (Config as any).db = { query: queryMock };
  });

  afterEach(() => {
    (Config as any).db = undefined;
  });

  it('trims the extra row, sets hasMore, and strips internal key columns', async () => {
    // Default id sort; id is not in fields, so it is selected internally.
    queryMock.mockResolvedValue([
      { title: 'a', id: 1 },
      { title: 'b', id: 2 },
      { title: 'c', id: 3 }
    ]);

    const { data, nextCursor, hasMore } = await postgres.readKeyset(
      'posts',
      ['title'],
      { limit: 2 }
    );

    expect(hasMore).toBe(true);
    expect(data).toEqual([{ title: 'a' }, { title: 'b' }]);
    // Cursor is derived from the last kept raw row
    expect(nextCursor).not.toBeNull();
    expect(decodeCursor(nextCursor!)).toEqual([2]);

    const [sql, options] = queryMock.mock.calls[0];
    expect(typeof sql).toBe('string');
    expect(options.replacements[options.replacements.length - 1]).toBe(3);
  });

  it('reports hasMore false and a null cursor on the final page', async () => {
    queryMock.mockResolvedValue([
      { title: 'a', id: 1 },
      { title: 'b', id: 2 }
    ]);

    const { data, nextCursor, hasMore } = await postgres.readKeyset(
      'posts',
      ['title'],
      { limit: 2 }
    );

    expect(hasMore).toBe(false);
    expect(data).toEqual([{ title: 'a' }, { title: 'b' }]);
    expect(nextCursor).toBeNull();
  });

  it('returns an empty page with no cursor when there are no rows', async () => {
    queryMock.mockResolvedValue([]);

    const { data, nextCursor, hasMore } = await postgres.readKeyset(
      'posts',
      ['title'],
      { limit: 10 }
    );

    expect(data).toEqual([]);
    expect(nextCursor).toBeNull();
    expect(hasMore).toBe(false);
  });

  it('keeps user-requested key columns and strips only internal ones', async () => {
    queryMock.mockResolvedValue([
      { title: 'a', id: 1, created_at: '2024-01-21T00:00:00.000Z' },
      { title: 'b', id: 2, created_at: '2024-01-22T00:00:00.000Z' }
    ]);

    const { data, nextCursor } = await postgres.readKeyset(
      'posts',
      ['id', 'title'],
      { limit: 1 },
      { sort: 'ASC', sortField: 'created_at' }
    );

    // created_at was selected internally: stripped from output;
    // id was requested by the user: kept
    expect(data).toEqual([{ title: 'a', id: 1 }]);
    // cursor still carries the sort value plus the user-selected id of the
    // last kept row
    expect(decodeCursor(nextCursor!)).toEqual(['2024-01-21T00:00:00.000Z', 1]);
  });

  it('strips an internally selected joined sort column before nesting', async () => {
    // users.name is the sort column and is NOT requested in fields, so it
    // is selected internally as users__hj__name; it must not leak into the
    // nested output (offset mode returns users: [] for this config).
    const joins: Join[] = [
      {
        table: 'users',
        type: 'inner',
        on: { left: 'posts.author_id', right: 'users.id' }
      }
    ];
    queryMock.mockResolvedValue([
      { title: 'a', id: 1, users__hj__name: 'bob' },
      { title: 'b', id: 2, users__hj__name: 'amy' },
      { title: 'c', id: 3, users__hj__name: 'eve' }
    ]);

    const { data, nextCursor, hasMore } = await postgres.readKeyset(
      'posts',
      ['posts.title'],
      { limit: 2 },
      { sort: 'ASC', sortField: 'users.name' },
      undefined,
      joins
    );

    expect(hasMore).toBe(true);
    // The internally selected sort value is gone from the nested output...
    expect(data).toEqual([
      { title: 'a', users: [] },
      { title: 'b', users: [] }
    ]);
    // ...but the cursor was still derived from the raw rows before stripping
    expect(decodeCursor(nextCursor!)).toEqual(['amy', 2]);
  });

  it('does not merge distinct records that share user-facing values', async () => {
    // Both rows carry the same title; only the internally selected id
    // distinguishes them. Stripping id before nestResults would collapse
    // the two records into one — this guards the strip-after-nest order.
    const joins: Join[] = [
      {
        table: 'users',
        type: 'inner',
        on: { left: 'posts.author_id', right: 'users.id' }
      }
    ];
    queryMock.mockResolvedValue([
      { title: 'same', id: 1 },
      { title: 'same', id: 2 }
    ]);

    const { data, hasMore } = await postgres.readKeyset(
      'posts',
      ['title'],
      { limit: 2 },
      undefined,
      undefined,
      joins
    );

    expect(hasMore).toBe(false);
    expect(data).toHaveLength(2);
    expect(data.map((record) => record.title)).toEqual(['same', 'same']);
  });
});
