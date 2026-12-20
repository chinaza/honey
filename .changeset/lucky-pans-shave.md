---
'@chinaza/honey': major
---

Upgrade to Express 5 (`express@^5.3.0`, `@types/express@^5`).

Breaking changes:

- Query parser: Express 5 defaults to the `simple` parser (Node `querystring`) instead of Express 4's `extended` (qs). Nested bracket-syntax query strings (`a[b]=c`) are no longer parsed into nested objects. Honey's own filter and pagination parameters are flat keys and are unaffected.
- `req.body`: body-parser 2.x no longer initializes `req.body` to `{}`. Honey restores the Express-4 contract on its own routes (bodyless requests see `{}`), but consumer middleware reading `req.body` outside honey routes should follow Express 5 semantics.
- Removed the built-in OpenAPI/Swagger integration (`express-oas-generator`): it is incompatible with Express 5 (it crashed app startup), was undocumented, and upstream does not support Express 5. Apps relying on the implicit `/api-docs` UI lose it.
- The app-level error handler now actually runs: it previously declared three arguments and was never treated as error-handling middleware, so unhandled route errors fell through to Express's default HTML error page. It now returns JSON — outside production the real error message (the error is always logged to the console); in production the static `{ message: 'Something went wrong' }` so internal details are not exposed to clients.
- Consumer route paths (`pathOverride`) using bare `*` wildcards must migrate to Express 5 named wildcards (`/*splat`, or `{/*splat}` to also match zero segments).
- Route params are URI-decoded: Express 5 (path-to-regexp v8) decodes percent-escapes in `req.params` (e.g. `/things/abc%20def` yields `id === 'abc def'`), whereas Express 4 returned the raw escaped value. This affects `getById`/`updateById`/`deleteById`/`upsertById` for IDs containing percent-escapes; ordinary numeric/UUID IDs are unaffected. The new behavior is the more correct one.

Unchanged: route patterns, filters, pagination, joins, the exit-middleware `next(data)` pattern, 404/503 fallbacks, JSON response contracts, and Node engine requirements. Covered by new Express 5 smoke tests.
