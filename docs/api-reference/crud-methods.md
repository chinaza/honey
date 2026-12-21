# CRUD Methods Reference

Complete reference for all HoneyJS CRUD methods with their options and return types.

## Method Summary

| Method | HTTP | Path | Body | Description |
|--------|------|------|------|-------------|
| [`honey.get()`](../guide/crud-operations.md#honeyget—list-resources) | GET | `/{resource}` | No | List resources |
| [`honey.getById()`](../guide/crud-operations.md#honeygetbyid—get-single-resource) | GET | `/{resource}/:id` | No | Get by identifier |
| [`honey.create()`](../guide/crud-operations.md#honeycreate—create-single-resource) | POST | `/{resource}` | Yes | Create resource |
| [`honey.bulkCreate()`](../guide/crud-operations.md#honeybulkcreate—create-multiple-resources) | POST | `/{resource}/bulk` | Yes (array) | Bulk create |
| [`honey.updateById()`](../guide/crud-operations.md#honeyupdatebyid—update-by-identifier) | PUT | `/{resource}/:id` | Yes | Update by ID |
| [`honey.update()`](../guide/crud-operations.md#honeyupdate—update-matching-resources) | PUT | `/{resource}` | Yes | Update matching |
| [`honey.upsertById()`](../guide/crud-operations.md#honeyupsertbyid—upsert-by-identifier) | PUT | `/{resource}/:id` | Yes | Upsert by ID |
| [`honey.upsert()`](../guide/crud-operations.md#honeyupsert—upsert-with-conflict-target) | PUT | `/{resource}` | Yes | Upsert by target |
| [`honey.deleteById()`](../guide/crud-operations.md#honeydeletebyid—delete-by-identifier) | DELETE | `/{resource}/:id` | No | Delete by ID |
| [`honey.delete()`](../guide/crud-operations.md#honeydelete—delete-matching-resources) | DELETE | `/{resource}/:id` | No | Delete matching |
| [`honey.query()`](../guide/crud-operations.md#honeyquery—raw-knex-query) | GET | `/{resource}` | No | Custom query |

---

## Common Options

All CRUD methods share these common options (where applicable):

| Option | Type | Description |
|--------|------|-------------|
| `resource` | `string` | Resource name (used in URL path) |
| `table` | `string` | Database table name (overrides resource for DB operations) |
| `pathOverride` | `string` | Custom route path |
| `methodOverride` | `'get' \| 'post' \| 'put' \| 'delete' \| 'patch'` | HTTP method override |
| `middleware` | `Middleware[]` | Route-specific request middleware |
| `exitMiddleware` | `ExitMiddleware[]` | Post-response middleware |
| `processResponseData` | `(data: any, req: Request) => any` | Transform response data |
| `processErrorResponse` | `(err: Error) => Error` | Customize error response |

---

## Method-Specific Options

### `honey.get()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `fields` | `string[]` | Yes | Fields to return |
| `filter` | `GetQueryFilter` | No | Query filters |
| `format` | `{ sort: 'ASC' \| 'DESC', sortField: string }` | No | Sorting |
| `joins` | `Join[]` | No | SQL joins |
| `filterPresets` | `Record<string, FilterPreset>` | No | Named presets |
| `shouldErrorOnNotFound` | `boolean` | No | Default: `true` |
| `cursorPagination` | `boolean` | No | Serve cursor-based (keyset) pagination via `?cursor=` instead of `?page=` offset pagination |

### `honey.getById()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `fields` | `string[]` | Yes | Fields to return |
| `idField` | `string` | No | Identifier field (default: `'id'`) |
| `filter` | `GetQueryFilter` | No | Additional filters |
| `joins` | `Join[]` | No | SQL joins |
| `shouldErrorOnNotFound` | `boolean` | No | Default: `true` |

### `honey.create()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `params` | `Record<string, 'string' \| 'number' \| 'boolean' \| '@updatedAt' \| 'json'>` | Yes | Request body schema |
| `message` | `string` | Yes | Success message |

### `honey.bulkCreate()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `params` | `Record<string, 'string' \| 'number' \| 'boolean' \| '@updatedAt' \| 'json'>` | Yes | Request body schema (per item) |
| `message` | `string` | No | Success message |

### `honey.updateById()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `params` | `Record<string, 'replace' \| 'inc' \| 'dec' \| '@updatedAt'>` | Yes | Update operations |
| `message` | `string` | Yes | Success message |
| `idField` | `string` | No | Identifier field |
| `filter` | `GetQueryFilter` | No | Additional WHERE conditions |

### `honey.update()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `params` | `Record<string, 'replace' \| 'inc' \| 'dec' \| '@updatedAt'>` | Yes | Update operations |
| `message` | `string` | Yes | Success message |
| `filter` | `GetQueryFilter` | **Yes** | Filter criteria (required) |

### `honey.upsertById()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `params` | `Record<string, 'replace' \| 'inc' \| 'dec' \| '@updatedAt'>` | Yes | Update operations |
| `message` | `string` | Yes | Success message |
| `idField` | `string` | **Yes** | Conflict detection field |
| `doNothingOnConflict` | `boolean` | No | Default: `false` |

### `honey.upsert()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `params` | `Record<string, 'replace' \| 'inc' \| 'dec' \| '@updatedAt'>` | Yes | Update operations |
| `message` | `string` | Yes | Success message |
| `conflictTarget` | `string[]` | **Yes** | Columns for conflict detection |
| `doNothingOnConflict` | `boolean` | No | Default: `false` |

### `honey.deleteById()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `message` | `string` | Yes | Success message |
| `idField` | `string` | No | Identifier field |
| `filter` | `GetQueryFilter` | No | Additional WHERE conditions |

### `honey.delete()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `message` | `string` | Yes | Success message |
| `filter` | `GetQueryFilter` | No | Filter criteria |
| `pathOverride` | `string` | Recommended | Use for true bulk delete |

### `honey.query()`

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `query` | `(knex: Knex, req: Request) => QueryBuilder` | Yes | Knex query function |
| `methodOverride` | `string` | No | Default: `'get'` |

> **Note:** `honey.query()` does not support the `table` option.

## Next Steps

- [CRUD Operations Guide](../guide/crud-operations.md) — Detailed examples and usage
- [Database Utilities](database-utilities.md) — Model definition and raw queries
- [Helpers](helpers.md) — Error handling, validation, transit
