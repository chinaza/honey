# Pagination

HoneyJS provides built-in pagination support for `honey.get()` and `honey.query()` endpoints.

## Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | `number` | `1` | Page number (1-indexed) |
| `limit` | `number` | Varies | Number of items per page |

## Basic Usage

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title', 'created_at']
});
```

**Request:** `GET /api/posts?page=2&limit=20`

**Response:**
```json
{
  "data": [
    { "id": 21, "title": "Post 21", "created_at": "2024-01-21T00:00:00.000Z" },
    { "id": 22, "title": "Post 22", "created_at": "2024-01-22T00:00:00.000Z" }
  ],
  "meta": {
    "pagination": {
      "total": 100,
      "pageSize": 20,
      "page": 2,
      "pageCount": 5
    }
  }
}
```

## Pagination Meta Fields

| Field | Type | Description |
|-------|------|-------------|
| `total` | `number` | Total number of records matching the filter |
| `pageSize` | `number` | Number of items per page |
| `page` | `number` | Current page number |
| `pageCount` | `number` | Total number of pages |

## Combining Pagination with Filters

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title', 'published'],
  filter: {
    published: { operator: '=', value: 'boolean' }
  },
  format: { sort: 'DESC', sortField: 'created_at' }
});
```

**Request:** `GET /api/posts?published=true&page=1&limit=10`

Pagination is applied **after** filtering, so `total` reflects only the filtered count.

## Combining Pagination with Joins

```typescript
honey.get({
  resource: 'posts',
  fields: ['posts.id', 'posts.title', 'users.name'],
  joins: [
    {
      table: 'users',
      type: 'inner',
      on: { left: 'posts.author_id', right: 'users.id' }
    }
  ]
});
```

**Request:** `GET /api/posts?page=1&limit=10`

## Custom Query Pagination

`honey.query()` also supports pagination:

```typescript
honey.query({
  resource: 'stats',
  query: (knex) => {
    return knex('posts')
      .select('author_id')
      .count('id as post_count')
      .groupBy('author_id');
  },
  pathOverride: '/stats/posts'
});
```

**Request:** `GET /api/stats/posts?page=1&limit=10`

## Disabling Pagination

If you need to disable pagination for a specific endpoint, you can use `processResponseData`:

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  processResponseData: (data) => {
    // Return just the data array without meta
    return data;
  }
});
```

## Cursor Pagination

For large datasets, `honey.get()` supports cursor-based (keyset) pagination, which avoids the `OFFSET` scan and the `COUNT(*)` total of offset pagination. Enable it per endpoint:

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title', 'created_at'],
  format: { sort: 'DESC', sortField: 'created_at' },
  cursorPagination: true
});
```

### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `cursor` | `string` | — | Opaque token from a previous response's `nextCursor`. Absent = first page. |
| `limit` | `number` | `10` | Number of items per page. |
| `page` | — | — | Ignored in cursor mode. |

**Request:** `GET /api/posts?limit=20` then `GET /api/posts?limit=20&cursor=<nextCursor>`

**Response:**
```json
{
  "data": [
    { "id": 21, "title": "Post 21", "created_at": "2024-01-21T00:00:00.000Z" }
  ],
  "meta": {
    "pagination": {
      "pageSize": 20,
      "nextCursor": "WyIyMDI0LTAxLTIx...",
      "hasMore": true
    }
  }
}
```

The final page returns `hasMore: false` and `nextCursor: null`. There is no `total`/`pageCount` — computing them would reintroduce the `COUNT(*)` cost cursor pagination exists to avoid. An empty result is a normal end-of-stream signal in cursor mode and never returns `404`.

### Ordering

Cursor pagination requires a deterministic order:

- If `format: { sort, sortField }` is configured, that order is used.
- Otherwise the endpoint falls back to `id ASC`.
- When sorting by a column other than `id`, the `id` column is appended as a tie-breaker (same direction), so rows sharing a sort value cannot be skipped or duplicated across pages.

### Cursor Guarantees and Limits

- **Opaque:** the cursor format is internal and may change between versions. Never construct or parse it client-side.
- **Tied to filter and sort:** a cursor is only valid for the same `filter`/`filterPresets`/`format` combination that produced it. Malformed, invalid, or shape-mismatched cursors return `400`; a structurally valid cursor whose value type does not match the column may instead surface as a database error.
- **Date/time sort keys are approximate:** cursor values round-trip through JSON as JavaScript dates, which carry millisecond precision, while Postgres timestamps are microsecond-precision. Rows whose sort values fall in the same millisecond at a page boundary can be duplicated (ASC) or skipped (DESC). Additionally, `timestamp without time zone` columns shift by the process UTC offset unless the server process runs in UTC. For correctness-critical pagination, sort by a unique, high-precision key (`id`, a uuid, or a monotonic integer) — the default `id ASC` sort is unaffected.
- **No NULLs in the sort key:** rows with a `NULL` value in the sort column cannot be paginated past correctly. Use a non-null sort column (or add a non-null tie column).
- **Forward only:** there is no previous-page cursor.
- `page` is ignored; offset parameters have no effect in cursor mode.

## Performance Considerations

- **Large datasets:** For tables with millions of rows, consider adding database indexes on filtered/sorted columns.
- **Cursor pagination:** prefer `cursorPagination: true` for endpoints over large tables — keyset pagination keeps deep pages as fast as the first.
- **Offset pagination:** uses SQL `OFFSET/LIMIT`. For very large offsets, switch the endpoint to `cursorPagination: true`.
- **Total count:** the `total` in offset pagination metadata requires a separate `COUNT(*)` query. If you don't need it, use cursor pagination or `honey.query()` for custom control.

## Next Steps

- [Filtering](filtering.md) — Learn about query filters
- [Response Processing](response-processing.md) — Transform paginated results
