# @promind/honey

## 2.1.0

### Minor Changes

- 10d548d: add cursor-based (keyset) pagination to `honey.get()` via the new `cursorPagination` option

## 2.0.0

### Major Changes

- 4d51987: Upgrade to Express 5 (`express@^5.3.0`, `@types/express@^5`).

  Breaking changes:

  - Query parser: Express 5 defaults to the `simple` parser (Node `querystring`) instead of Express 4's `extended` (qs). Nested bracket-syntax query strings (`a[b]=c`) are no longer parsed into nested objects. Honey's own filter and pagination parameters are flat keys and are unaffected.
  - `req.body`: body-parser 2.x no longer initializes `req.body` to `{}`. Honey restores the Express-4 contract on its own routes (bodyless requests see `{}`), but consumer middleware reading `req.body` outside honey routes should follow Express 5 semantics.
  - Removed the built-in OpenAPI/Swagger integration (`express-oas-generator`): it is incompatible with Express 5 (it crashed app startup), was undocumented, and upstream does not support Express 5. Apps relying on the implicit `/api-docs` UI lose it.
  - The app-level error handler now actually runs: it previously declared three arguments and was never treated as error-handling middleware, so unhandled route errors fell through to Express's default HTML error page. It now returns JSON — outside production the real error message (the error is always logged to the console); in production the static `{ message: 'Something went wrong' }` so internal details are not exposed to clients.
  - Consumer route paths (`pathOverride`) using bare `*` wildcards must migrate to Express 5 named wildcards (`/*splat`, or `{/*splat}` to also match zero segments).
  - Route params are URI-decoded: Express 5 (path-to-regexp v8) decodes percent-escapes in `req.params` (e.g. `/things/abc%20def` yields `id === 'abc def'`), whereas Express 4 returned the raw escaped value. This affects `getById`/`updateById`/`deleteById`/`upsertById` for IDs containing percent-escapes; ordinary numeric/UUID IDs are unaffected. The new behavior is the more correct one.

  Unchanged: route patterns, filters, pagination, joins, the exit-middleware `next(data)` pattern, 404/503 fallbacks, JSON response contracts, and Node engine requirements. Covered by new Express 5 smoke tests.

## 1.54.2

### Patch Changes

- Patch

## 1.54.1

### Patch Changes

- Patch

## 1.54.0

### Minor Changes

- b773215: add support for nullable filters

## 1.53.1

### Patch Changes

- Patch

## 1.53.0

### Minor Changes

- f94fcb6: add new and improved request logger middleware to replace morgan

## 1.52.0

### Minor Changes

- afb0770: add support for filter presets

## 1.51.1

### Patch Changes

- Patch

## 1.51.0

### Minor Changes

- 3264b55: introduce support for bulk create

## 1.50.0

### Minor Changes

- 3264b55: introduce support for bulk create

## 1.49.0

### Minor Changes

- 3264b55: introduce support for bulk create

## 1.48.0

### Minor Changes

- 3264b55: introduce support for bulk create

## 1.47.24

### Patch Changes

- Patch

## 1.47.23

### Patch Changes

- Patch

## 1.47.22

### Patch Changes

- Patch

## 1.47.21

### Patch Changes

- Patch

## 1.47.20

### Patch Changes

- Patch

## 1.47.19

### Patch Changes

- Patch

## 1.47.18

### Patch Changes

- Patch

## 1.47.17

### Patch Changes

- Patch

## 1.47.16

### Patch Changes

- Patch

## 1.47.14

### Patch Changes

- Patch

## 1.47.13

### Patch Changes

- Patch

## 1.47.12

### Patch Changes

- Patch

## 1.47.10

### Patch Changes

- Patch

## 1.47.8

### Patch Changes

- Patch

## 1.47.6

### Patch Changes

- Patch

## 1.47.2

### Patch Changes

- Patch

## 1.47.1

### Patch Changes

- Patch

## 1.47.0

### Minor Changes

- 00ed488: add optional shouldErrorOnNotFound flag for GET operations

## 1.46.3

### Patch Changes

- Patch

## 1.46.2

### Patch Changes

- Patch

## 1.46.1

### Patch Changes

- Patch

## 1.46.0

### Minor Changes

- 6889afa: Add request transit utility for Express requests and upgrade TypeScript to 5.8.3.

## 1.45.1

### Patch Changes

- Patch

## 1.44.2

### Patch Changes

- Patch

## 1.44.1

### Patch Changes

- Patch

## 1.44.0

### Minor Changes

- f827d97: Add `doNothingOnConflict` option for upsert operations to prevent updates on conflict.

## 1.43.0

### Minor Changes

- 15f6363: Add `isInsert` property to the request object, populated by the upsert controller based on the database's `xmax` value to indicate if a row was inserted.

## 1.42.0

### Minor Changes

- 4c3bad9: add support for in/not-in filters using csv

## 1.41.3

### Patch Changes

- Patch

## 1.41.2

### Patch Changes

- afe3d4e: remove async support from query function

## 1.41.1

### Patch Changes

- 2c30339: Remove unnecessary Promise.resolve around the query function call

## 1.41.0

### Minor Changes

- 8f82e82: support async query functions in queryController

## 1.40.0

### Minor Changes

- 2a73ea2: Update the `upsertByIdController` and `upsertController` to handle the response data correctly by accessing the first element of the result. This change ensures proper data formatting in the response.

## 1.39.1

### Patch Changes

- Patch

## 1.39.0

### Minor Changes

- dec4f79: introduce joins and custom queries

## 1.38.8

### Patch Changes

- Patch

## 1.38.7

### Patch Changes

- Patch

## 1.38.6

### Patch Changes

- Patch

## 1.38.5

### Patch Changes

- Patch

## 1.38.4

### Patch Changes

- Patch

## 1.38.2

### Patch Changes

- Patch

## 1.38.1

### Patch Changes

- Patch

## 1.38.0

### Minor Changes

- a896341: add standalone delete route

## 1.37.0

### Minor Changes

- 660aadb: add support for filter param retrieval location and filter override value callback

## 1.36.2

### Patch Changes

- Patch

## 1.36.1

### Patch Changes

- Patch

## 1.36.0

### Minor Changes

- 7038522: allow all sequelize options for raw query

## 1.35.0

### Minor Changes

- ec2733c: add support for method override

## 1.34.5

### Patch Changes

- Patch

## 1.34.4

### Patch Changes

- Patch

## 1.34.3

### Patch Changes

- Patch

## 1.34.2

### Patch Changes

- Patch

## 1.34.1

### Patch Changes

- Patch

## 1.34.0

### Minor Changes

- a4273b9: switch to knex for query building

## 1.33.4

### Patch Changes

- Patch

## 1.33.3

### Patch Changes

- Patch

## 1.33.2

### Patch Changes

- Patch

## 1.33.1

### Patch Changes

- Patch

## 1.33.0

### Minor Changes

- 84686ff: add support for override values in filters

## 1.32.1

### Patch Changes

- Patch

## 1.32.0

### Minor Changes

- f788ffb: add support for additional filter query to getbyid

## 1.31.0

### Minor Changes

- 01fe775: add support for additional filter query to updatebyid

## 1.30.1

### Patch Changes

- Patch

## 1.30.0

### Minor Changes

- e3a1bde: add support for additional filter query to deletion resource

## 1.29.0

### Minor Changes

- eafc865: add request data validation

## 1.28.2

### Patch Changes

- Patch

## 1.28.1

### Patch Changes

- Patch

## 1.28.0

### Minor Changes

- 35be0f6: add error response processing function

## 1.27.3

### Patch Changes

- Patch

## 1.27.2

### Patch Changes

- Patch

## 1.27.1

### Patch Changes

- Patch

## 1.27.0

### Minor Changes

- 50d7761: expose more types

## 1.26.0

### Minor Changes

- 183512a: add support for table name override

## 1.25.4

### Patch Changes

- eb1f657: bug fix: remove id from request path for update method

## 1.25.2

### Patch Changes

- Patch

## 1.25.1

### Patch Changes

- Patch

## 1.25.0

### Minor Changes

- 0231e1d: add support for custom id field on delete endpoints

## 1.24.6

### Patch Changes

- Patch

## 1.24.5

### Patch Changes

- 530dbd3: fix misuse of processResponseData

## 1.24.4

### Patch Changes

- Patch

## 1.24.3

### Patch Changes

- Patch

## 1.24.2

### Patch Changes

- Patch

## 1.24.1

### Patch Changes

- Patch

## 1.24.0

### Minor Changes

- 7a4e415: update dependencies

## 1.23.1

### Patch Changes

- Patch

## 1.23.0

### Minor Changes

- 6d54494: add upsert and update controllers

## 1.22.3

### Patch Changes

- 1d537f5: fix issue with upsert

## 1.22.2

### Patch Changes

- Patch

## 1.22.1

### Patch Changes

- Patch

## 1.22.0

### Minor Changes

- d28cd30: add support for upsert

## 1.21.3

### Patch Changes

- 36a36f3: fix unreachable code

## 1.21.2

### Patch Changes

- 9bb4921: fix

## 1.21.1

### Patch Changes

- 1c456d7: make req param in processResponseData compulsory

## 1.21.0

### Minor Changes

- e9ae5d5: add request object to process response data

## 1.20.1

### Patch Changes

- 9b7cead: only log response in non-prod to reduce noise

## 1.20.0

### Minor Changes

- 3fe7e9f: remove duplicate code and specify default exit middleware for logging response

## 1.19.0

### Minor Changes

- 27628ba: add support for response data preprocessing

## 1.18.1

### Patch Changes

- 887a3f3: fix

## 1.18.0

### Minor Changes

- e0bfb0f: add full support for raw routes

## 1.17.2

### Patch Changes

- 821421e: expose express raw only

## 1.17.1

### Patch Changes

- 74b8130: expose express

## 1.17.0

### Minor Changes

- 573a9d1: make update and create params optional

## 1.16.1

### Patch Changes

- f656269: return pagination only when used

## 1.16.0

### Minor Changes

- 449a01b: remove GET filters when not present in query params

## 1.15.6

### Patch Changes

- e2289fa: fix table supporting casing

## 1.15.5

### Patch Changes

- fc2fd51: make get query filter optional

## 1.15.4

### Patch Changes

- 61f6c43: fix json formatting for update queriess

## 1.15.3

### Patch Changes

- 77ec734: fix typescript error

## 1.15.2

### Patch Changes

- cc75e3a: do not format json

## 1.15.1

### Patch Changes

- c870306: do not format json

## 1.15.0

### Minor Changes

- fbfeb34: add support for json datatype

## 1.14.3

### Patch Changes

- ce78005: init model

## 1.14.2

### Patch Changes

- 874e3e0: fix binding in model creator

## 1.14.1

### Patch Changes

- 10bc2ba: bind ModelCreator

## 1.14.0

### Minor Changes

- 3eaaf64: add model creator

## 1.13.5

### Patch Changes

- d8b072d: fix function naming

## 1.13.4

### Patch Changes

- d35cf32: fix

## 1.13.3

### Patch Changes

- 54aa6f7: expose express

## 1.13.2

### Patch Changes

- 30d38f0: add more exposed types

## 1.13.1

### Patch Changes

- bc6b6a9: expose all sequelize types

## 1.13.0

### Minor Changes

- bae12c1: refactor for early init of sequelize

## 1.12.0

### Minor Changes

- e4a0c22: add data override for create response and expose http error utility methods

## 1.11.0

### Minor Changes

- ff95bcf: fix race condition and remove params from setupDB call

## 1.10.2

### Patch Changes

- 5c3e838: fix binding for config export

## 1.10.1

### Patch Changes

- b4bc78d: avoid duplicate db connections

## 1.10.0

### Minor Changes

- 082e063: expose db setup

## 1.9.0

### Minor Changes

- ec2d1ee: change response structure for post requests

## 1.8.2

### Patch Changes

- 3c958a1: make params in db query optional

## 1.8.1

### Patch Changes

- e5f5e1a: make replacements optional in db query util

## 1.8.0

### Minor Changes

- 702bf79: add raw db querying utility

## 1.7.0

### Minor Changes

- 1157337: add id field support to update by id

## 1.6.0

### Minor Changes

- 6dc1c38: add jsdoc for fields and fix middleware return type

## 1.5.5

### Patch Changes

- ef81f03: remove duplicate middleware declaration

## 1.5.4

### Patch Changes

- 8f255d8: grant write permission to GH action
- 8cb3cd5: fix GH Actions
- 8bf547b: fix GH actions
- 794d0bd: fix GH action
- d1e2482: extend middleware interface to support data param

## 1.5.0

### Minor Changes

- return id on data creation requests

## 1.4.1

### Patch Changes

- specify exit middleware type

## 1.4.0

### Minor Changes

- add support for exit Middleware

## 1.3.3

### Patch Changes

- fix routePrefix declaration

## 1.3.2

### Patch Changes

- change metadata interface for createHoney to include routePrefix

## 1.3.1

### Patch Changes

- refactor path prefixing moving default api prefix to the root level

## 1.3.0

### Minor Changes

- add the ability to override paths
