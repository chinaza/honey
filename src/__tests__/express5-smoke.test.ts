import { once } from 'events';
import http from 'http';
import { AddressInfo } from 'net';
import ExpressApp from '../services/express';
import Honey from '../services/honey';
import Config from '../config';

/**
 * Express 5 migration smoke tests.
 *
 * These exercise the express-facing seams of the library on Express 5:
 * app boot, route dispatch, req.query filter reading, the Express-4
 * req.body contract for bodyless requests, the 404 fallback, the
 * arity-4 error handler, and the next(data) exit-middleware pattern.
 * The database layer (sequelize/knex) is unchanged by the migration and
 * is replaced here with a recording fake.
 */

type DbCall = { method: string; args: unknown[] };

const makeFakeDb = () => {
  const calls: DbCall[] = [];
  const fake = new Proxy(
    {},
    {
      get:
        (_target, prop: string) =>
        async (...args: unknown[]) => {
          calls.push({ method: prop, args });
          switch (prop) {
            case 'create':
            case 'bulkCreate':
              return [{ id: 'test-id' }];
            case 'read':
              return [{ id: 'test-id', name: 'test' }];
            default:
              return { affected: 1 };
          }
        }
    }
  );
  return { fake, calls };
};

describe('Express 5 smoke', () => {
  const { fake: fakeDb, calls: dbCalls } = makeFakeDb();

  let expressApp: ExpressApp;
  let server: http.Server;
  let baseUrl: string;
  let exitData: unknown;

  // Express only treats a middleware as an error-channel recipient when it
  // declares all four arguments; the exit-middleware contract relies on that.
  const exitCapture = (
    data: unknown,
    _req: unknown,
    _res: unknown,
    _next: unknown
  ) => {
    exitData = data;
  };

  beforeAll(async () => {
    // dbCheck only tests truthiness; the controllers below use the fake db.
    (Config as unknown as { db: unknown }).db = {};

    expressApp = new ExpressApp(0);
    const honey = new Honey(expressApp, fakeDb as never);

    honey.create({
      resource: 'things',
      params: { name: 'string' },
      message: 'created',
      exitMiddleware: [exitCapture as never]
    });
    honey.get({
      resource: 'things',
      fields: ['id', 'name'],
      filter: { name: { operator: '=', value: 'string' } }
    });
    honey.deleteById({
      resource: 'things',
      message: 'deleted',
      filter: { name: { operator: '=', value: 'string' } }
    });

    // Route whose handler forwards an error, to exercise the app-level
    // error handler (arity 4 — only four-argument middleware is treated
    // as an error handler by Express).
    expressApp.appRoutes.get('/boom', (_req, _res, next) => {
      next(new Error('boom'));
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
    dbCalls.length = 0;
    exitData = undefined;
  });

  it('boots and dispatches a registered GET route, reading filters from req.query', async () => {
    const res = await fetch(`${baseUrl}/api/things?name=test`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      data: [{ id: 'test-id', name: 'test' }],
      meta: {}
    });

    const read = dbCalls.find((c) => c.method === 'read');
    expect(read).toBeDefined();
    // filter from the query string, formatted by formatReadFilter
    expect(read?.args[2]).toEqual({ name: { operator: '=', value: 'test' } });
  });

  it('creates a record from a JSON body and delivers data to exit middleware', async () => {
    const res = await fetch(`${baseUrl}/api/things`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'x' })
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      message: 'created',
      data: { id: 'test-id' }
    });

    // The next(data) pattern still reaches arity-4 exit middleware on E5.
    expect(exitData).toEqual({ message: 'created', data: { id: 'test-id' } });
  });

  it('handles a bodyless POST without crashing (Express-4 body contract)', async () => {
    const res = await fetch(`${baseUrl}/api/things`, { method: 'POST' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      message: 'created',
      data: { id: 'test-id' }
    });

    const create = dbCalls.find((c) => c.method === 'create');
    expect(create?.args[1]).toEqual({});
  });

  it('handles a bodyless DELETE without crashing', async () => {
    const res = await fetch(`${baseUrl}/api/things/42`, { method: 'DELETE' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: 'deleted' });

    const del = dbCalls.find((c) => c.method === 'delete');
    expect(del).toBeDefined();
  });

  it('returns the JSON 404 fallback for unknown paths', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ message: 'Endpoint does not exist' });
  });

  it('503s while the database is not initialized', async () => {
    (Config as unknown as { db: unknown }).db = undefined;
    try {
      const res = await fetch(`${baseUrl}/api/things`);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({
        message: 'DB Initialization in progress'
      });
    } finally {
      (Config as unknown as { db: unknown }).db = {};
    }
  });

  it('answers unhandled route errors with JSON from the arity-4 error handler', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const res = await fetch(`${baseUrl}/api/boom`);
      expect(res.status).toBe(500);
      // Outside production the real message is returned for debuggability.
      expect(await res.json()).toEqual({ message: 'boom' });
      // The error is always logged to the console.
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy.mock.calls[0][0]).toBeInstanceOf(Error);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('returns the static message in production', async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const res = await fetch(`${baseUrl}/api/boom`);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ message: 'Something went wrong' });
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
      if (previousNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = previousNodeEnv;
      }
    }
  });
});
