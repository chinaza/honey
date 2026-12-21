import { once } from 'events';
import http from 'http';
import { AddressInfo } from 'net';
import ExpressApp from '../services/express';
import Honey from '../services/honey';
import Postgres from '../services/postgres';
import Config from '../config';

/**
 * Cursor-pagination endpoint tests over real HTTP.
 *
 * The controller, the Postgres service, and the keyset SQL generator all
 * run for real; only the database round trip is faked via Config.db.query,
 * following the express5-smoke test conventions. This covers the seams the
 * pure-function suites cannot reach: query-param handling, error statuses
 * (invalid and shape-mismatched cursors must be 400, never 500), the
 * end-of-stream empty page, and the response meta shape.
 */

describe('cursor pagination endpoints', () => {
  let expressApp: ExpressApp;
  let server: http.Server;
  let baseUrl: string;
  let queryMock: jest.Mock;

  const rows = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: `thing-${i + 1}`,
      created_at: `2024-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`
    }));

  beforeAll(async () => {
    queryMock = jest.fn();
    (Config as unknown as { db: unknown }).db = { query: queryMock };

    expressApp = new ExpressApp(0);
    const honey = new Honey(expressApp, new Postgres());

    honey.get({
      resource: 'things',
      fields: ['id', 'name'],
      format: { sort: 'ASC', sortField: 'created_at' },
      cursorPagination: true
    });

    server = expressApp.app.listen(0);
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    queryMock.mockReset();
  });

  it('serves the first page with cursor meta and fetches limit + 1 rows', async () => {
    queryMock.mockResolvedValue(rows(3));

    const res = await fetch(`${baseUrl}/api/things?limit=2`);
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.data).toHaveLength(2);
    expect(body.data[0]).toEqual({ id: 1, name: 'thing-1' });
    expect(body.meta.pagination.pageSize).toBe(2);
    expect(body.meta.pagination.hasMore).toBe(true);
    expect(typeof body.meta.pagination.nextCursor).toBe('string');

    // The keyset SQL is generated for real: deterministic order with the id
    // tie-breaker, one extra row, no offset, no count.
    const [sql, options] = queryMock.mock.calls[0];
    expect(sql).toContain('order by "created_at" ASC, "things"."id" ASC');
    expect(sql).not.toMatch(/offset/i);
    expect(sql).not.toMatch(/count\(/i);
    expect(options.replacements[options.replacements.length - 1]).toBe(3);
  });

  it('defaults the page size to 10', async () => {
    queryMock.mockResolvedValue(rows(5));

    const res = await fetch(`${baseUrl}/api/things`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.meta.pagination.pageSize).toBe(10);
    expect(body.meta.pagination.hasMore).toBe(false);
    // Final page carries no next cursor
    expect(body.meta.pagination.nextCursor).toBeNull();
  });

  it('passes a following cursor through to the keyset predicate', async () => {
    queryMock.mockResolvedValue(rows(1));
    // A cursor with the two-value key shape this endpoint expects
    const cursor = Buffer.from(
      JSON.stringify(['2024-01-01T00:00:00.000Z', 1])
    ).toString('base64url');

    const res = await fetch(`${baseUrl}/api/things?limit=5&cursor=${cursor}`);
    expect(res.status).toBe(200);

    const [sql] = queryMock.mock.calls[0];
    expect(sql).toContain('"created_at" >');
    expect(sql).toContain('"things"."id" >');
  });

  it('rejects a garbage cursor with 400', async () => {
    const res = await fetch(`${baseUrl}/api/things?cursor=not-a-cursor!!`);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: 'Invalid cursor' });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('rejects a repeated cursor param with 400', async () => {
    const res = await fetch(`${baseUrl}/api/things?cursor=aaa&cursor=bbb`);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: 'Invalid cursor' });
  });

  it('rejects a shape-mismatched cursor with 400, not 500', async () => {
    // Valid base64url token, but a one-value key tuple for a two-value key
    // shape (e.g. a cursor issued under a different sort configuration).
    const cursor = Buffer.from(JSON.stringify([42])).toString('base64url');

    const res = await fetch(`${baseUrl}/api/things?cursor=${cursor}`);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: 'Invalid cursor' });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('returns an empty page with hasMore false at end of stream, never 404', async () => {
    queryMock.mockResolvedValue([]);

    const res = await fetch(`${baseUrl}/api/things?limit=10`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: [],
      meta: {
        pagination: {
          pageSize: 10,
          nextCursor: null,
          hasMore: false
        }
      }
    });
  });
});
