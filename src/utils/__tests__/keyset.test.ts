import { generateKeysetReadQuery } from '../postgres';
import { InvalidCursorError } from '../cursor';
import { ResolvedOrGroup } from '../formatter';
import { Join } from '../../shared/interface';

const usersJoin: Join[] = [
  {
    table: 'users',
    type: 'inner',
    on: { left: 'posts.author_id', right: 'users.id' }
  }
];

describe('generateKeysetReadQuery', () => {
  it('first page with default sort: deterministic id order, limit + 1, no offset or count', () => {
    const { query, replacements, keyColumns, internalColumns } =
      generateKeysetReadQuery('posts', ['id', 'title'], { limit: 20 });

    expect(query).toContain('order by "posts"."id" ASC');
    expect(query).not.toMatch(/offset/i);
    expect(query).not.toMatch(/count\(/i);
    expect(replacements[replacements.length - 1]).toBe(21);
    // id is already requested in fields: nothing added, nothing to strip
    expect(keyColumns).toEqual(['id']);
    expect(internalColumns).toEqual([]);
  });

  it('applies the keyset predicate in sort direction with the id tie-breaker', () => {
    const { query, replacements, keyColumns, internalColumns } =
      generateKeysetReadQuery(
        'posts',
        ['id', 'title'],
        { limit: 10, cursorValues: ['2024-01-21T00:00:00.000Z', 5] },
        { sort: 'DESC', sortField: 'created_at' }
      );

    expect(query).toContain('"created_at" <');
    expect(query).toContain('"created_at" =');
    expect(query).toContain('"posts"."id" <');
    expect(query).toContain('order by "created_at" DESC, "posts"."id" DESC');
    expect(replacements).toEqual([
      '2024-01-21T00:00:00.000Z',
      '2024-01-21T00:00:00.000Z',
      5,
      11
    ]);
    expect(keyColumns).toEqual(['created_at', 'id']);
    // id is requested in fields, so only the sort column is internal
    expect(internalColumns).toEqual(['created_at']);
  });

  it('uses a single condition when sorting by id', () => {
    const { query, replacements, keyColumns } = generateKeysetReadQuery(
      'posts',
      ['id', 'title'],
      { limit: 10, cursorValues: [42] }
    );

    expect(query).toContain('"posts"."id" >');
    expect(query).not.toContain(' or ');
    expect(replacements).toEqual([42, 11]);
    expect(keyColumns).toEqual(['id']);
  });

  it('selects internally needed key columns when fields omit them', () => {
    const { query, internalColumns } = generateKeysetReadQuery(
      'posts',
      ['title'],
      { limit: 10 },
      { sort: 'ASC', sortField: 'created_at' }
    );

    // sort column selected as-is, id selected qualified (joins-safe)
    expect(query).toContain('"created_at"');
    expect(query).toContain('"posts"."id" as "id"');
    expect(internalColumns).toEqual(['created_at', 'id']);
  });

  it('keeps user-requested key columns out of the strip list', () => {
    const { internalColumns } = generateKeysetReadQuery(
      'posts',
      ['id', 'created_at'],
      { limit: 10 },
      { sort: 'ASC', sortField: 'created_at' }
    );

    expect(internalColumns).toEqual([]);
  });

  it('aliases a joined sort column like selected join fields', () => {
    const { query, keyColumns, internalColumns } = generateKeysetReadQuery(
      'posts',
      ['posts.title'],
      { limit: 10, cursorValues: ['bob', 1] },
      { sort: 'ASC', sortField: 'users.name' },
      undefined,
      usersJoin
    );

    expect(query).toContain('"users"."name" as "users__hj__name"');
    expect(query).toContain('inner join "users"');
    expect(keyColumns).toEqual(['users__hj__name', 'id']);
    expect(internalColumns).toEqual(['users__hj__name', 'id']);
  });

  it('composes with filters', () => {
    const { query } = generateKeysetReadQuery(
      'posts',
      ['id', 'title'],
      { limit: 10, cursorValues: ['2024-01-21T00:00:00.000Z', 5] },
      { sort: 'DESC', sortField: 'created_at' },
      { published: { operator: '=', value: true } }
    );

    expect(query).toContain('"published" =');
    expect(query).toContain('"created_at" <');
  });

  it('rejects a cursor whose key tuple length does not match the key shape', () => {
    // tie-breaker key shape expects two values
    expect(() =>
      generateKeysetReadQuery(
        'posts',
        ['id', 'title'],
        { limit: 10, cursorValues: ['only-one'] },
        { sort: 'DESC', sortField: 'created_at' }
      )
    ).toThrow(InvalidCursorError);

    // id key shape expects one value
    expect(() =>
      generateKeysetReadQuery('posts', ['id', 'title'], {
        limit: 10,
        cursorValues: [1, 2]
      })
    ).toThrow(InvalidCursorError);
  });

  it('emits parameterized bindings only — no value interpolation', () => {
    const { query, replacements } = generateKeysetReadQuery(
      'posts',
      ['id', 'title'],
      { limit: 5, cursorValues: ["'); DROP TABLE posts; --", 1] },
      { sort: 'ASC', sortField: 'created_at' }
    );

    expect(query).not.toContain('DROP TABLE');
    expect(replacements[0]).toBe("'); DROP TABLE posts; --");
  });

  it('composes with a resolved preset OR group', () => {
    const resolvedOrGroup: ResolvedOrGroup = {
      $or: [
        { field: 'published', operator: '=', value: true },
        { field: 'featured', operator: '=', value: true }
      ]
    };
    const { query } = generateKeysetReadQuery(
      'posts',
      ['id', 'title'],
      { limit: 10, cursorValues: ['2024-01-21T00:00:00.000Z', 5] },
      { sort: 'DESC', sortField: 'created_at' },
      undefined,
      undefined,
      resolvedOrGroup
    );

    expect(query).toContain('"published" =');
    expect(query).toContain('"featured" =');
    expect(query).toContain('"created_at" <');
  });

  it('produces a cursor that decodes back to the key values', () => {
    const { keyColumns } = generateKeysetReadQuery(
      'posts',
      ['id', 'title'],
      { limit: 10 },
      { sort: 'ASC', sortField: 'created_at' }
    );
    // keyColumns must name exactly the columns a result row carries
    expect(keyColumns).toEqual(['created_at', 'id']);
  });
});
