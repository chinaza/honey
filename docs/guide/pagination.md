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

## Performance Considerations

- **Large datasets:** For tables with millions of rows, consider adding database indexes on filtered/sorted columns.
- **Offset pagination:** HoneyJS uses SQL `OFFSET/LIMIT` pagination. For very large offsets, consider keyset pagination (cursor-based) implemented via `honey.query()`.
- **Total count:** The `total` in pagination metadata requires a separate `COUNT(*)` query. If you don't need it, use `honey.query()` for custom control.

## Next Steps

- [Filtering](filtering.md) — Learn about query filters
- [Response Processing](response-processing.md) — Transform paginated results
