# Filtering

HoneyJS provides a powerful filtering system for querying resources. Filters can be applied to `honey.get()`, `honey.getById()`, `honey.updateById()`, `honey.update()`, `honey.deleteById()`, and `honey.delete()`.

## Basic Filter Syntax

Filters are defined as an object where keys are field names and values specify the operator and value type:

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title', 'published'],
  filter: {
    published: {
      operator: '=',
      value: 'boolean'
    },
    author_id: {
      operator: '=',
      value: 'number'
    }
  }
});
```

**Request:** `GET /api/posts?published=true&author_id=1`

## Filter Operators

| Operator | SQL Equivalent | Description |
|----------|---------------|-------------|
| `'='` | `=` | Equal to |
| `'!='` | `!=` | Not equal to |
| `'<'` | `<` | Less than |
| `'<= '` | `<=` | Less than or equal |
| `'>'` | `>` | Greater than |
| `'>='` | `>=` | Greater than or equal |
| `'in'` | `IN (...)` | Value in array |
| `'not in'` | `NOT IN (...)` | Value not in array |
| `'like'` | `ILIKE ...` | Case-insensitive substring match |
| `'not like'` | `NOT ILIKE ...` | Case-insensitive not matching |
| `'is null'` | `IS NULL` | Field is null |
| `'is not null'` | `IS NOT NULL` | Field is not null |

> **Note:** `'like'` uses PostgreSQL `ILIKE` for case-insensitive matching.

## Filter Value Types

| Type | Description | Example Input | Parsed Value |
|------|-------------|---------------|--------------|
| `'string'` | String value | `"hello"` | `"hello"` |
| `'number'` | Numeric value | `"42"` | `42` |
| `'boolean'` | Boolean value | `"true"` / `"false"` | `true` / `false` |
| `'json'` | JSON field | `'{"key":"value"}'` | `{ key: "value" }` |
| `'csv'` | Comma-separated values | `"1,2,3"` | `[1, 2, 3]` |
| `'as-is'` | Pass through unchanged | — | Used with `overrideValue` |

### CSV Type Example

When using `value: 'csv'`, the library automatically splits comma-separated strings into arrays. This is useful for `'in'` queries:

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  filter: {
    id: { operator: 'in', value: 'csv' }
  }
});
```

**Request:** `GET /api/posts?id=1,2,3`

**Generated SQL:** `WHERE id IN (1, 2, 3)`

## Filter Locations

By default, filter values are read from the query string. You can change this using the `location` option:

| Location | Description | Example |
|----------|-------------|---------|
| `'query'` | Query string (default) | `?title=hello` |
| `'body'` | Request body | `{"title": "hello"}` |
| `'headers'` | Request headers | `X-Title: hello` |
| `'params'` | URL parameters | `/api/posts/:title` |
| `'request'` | Full request object | Custom logic in `overrideValue` |

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  filter: {
    // Read from query string (default)
    title: { operator: 'like', value: 'string', location: 'query' },
    // Read from request body
    status: { operator: '=', value: 'string', location: 'body' },
    // Read from header
    'x-tenant-id': { operator: '=', value: 'number', location: 'headers' }
  }
});
```

## Override Value

The `overrideValue` option lets you force a specific filter value regardless of the request:

### Static Override

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  filter: {
    published: {
      operator: '=',
      value: 'as-is',
      overrideValue: true // Always filter for published posts
    }
  }
});
```

### Dynamic Override (Factory Function)

When `value` is set to `'as-is'`, the `overrideValue` is used instead of request data. Use a factory function for dynamic values:

```typescript
honey.get({
  resource: 'bookings',
  fields: ['id', 'status', 'scheduled_at'],
  filter: {
    scheduled_at: {
      operator: '>',
      value: 'as-is',
      overrideValue: () => new Date() // Current time at request
    },
    author_id: {
      operator: '=',
      value: 'as-is',
      overrideValue: (req) => req.user?.id // User ID from auth middleware
    }
  }
});
```

> **Best Practice:** Use the factory form `() => value` whenever the value must reflect the current moment (timestamps, session data, etc.).

## Logical OR Conditions

Use nested objects for OR conditions:

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  filter: {
    $or: {
      title: { operator: 'like', value: 'string' },
      content: { operator: 'like', value: 'string' }
    }
  }
});
```

**Request:** `GET /api/posts?title=hello&content=world`

**Generated SQL:** `WHERE title ILIKE '%hello%' OR content ILIKE '%world%'`

---

## Filter Presets

Filter presets let you define named, server-side filter configurations that callers can activate via the `?preset=<name>` query parameter. They are useful for exposing fixed filtered views of a resource.

### Basic Preset Example

```typescript
honey.get({
  resource: 'bookings',
  fields: ['id', 'status', 'scheduled_at', 'customer_id'],
  filterPresets: {
    // GET /api/bookings?preset=upcoming
    upcoming: [
      {
        $and: [
          { status: { operator: '=', value: 'as-is', overrideValue: 'confirmed' } },
          { scheduled_at: { operator: '>', value: 'as-is', overrideValue: () => new Date() } }
        ]
      }
    ],

    // GET /api/bookings?preset=completed
    completed: [
      { status: { operator: '=', value: 'as-is', overrideValue: 'completed' } },
      {
        $and: [
          { status: { operator: '=', value: 'as-is', overrideValue: 'confirmed' } },
          { scheduled_at: { operator: '<', value: 'as-is', overrideValue: () => new Date() } }
        ]
      }
    ],

    // GET /api/bookings?preset=cancelled
    cancelled: [
      { status: { operator: '=', value: 'as-is', overrideValue: 'cancelled' } }
    ]
  }
});
```

### Preset Logic Model

| Structure | SQL Equivalent |
|-----------|---------------|
| `[A, B]` (top-level array) | `A OR B` |
| `{ $and: [A, B] }` | `A AND B` |
| `[A, { $and: [B, C] }]` | `A OR (B AND C)` |

### HTTP Behavior

| Request | Behavior |
|---------|----------|
| `GET /api/bookings` | No preset applied — returns all bookings |
| `GET /api/bookings?preset=upcoming` | Applies the `upcoming` preset |
| `GET /api/bookings?preset=unknown` | Returns **HTTP 400** — unknown preset name |

### Backward Compatibility

`filterPresets` is additive. Existing `filter` configurations are unaffected — both can be used together on the same endpoint. If no `?preset=` query parameter is supplied, no OR clause is added.

---

## Combining Filters with Joins

When using joins, fields can use dot-notation to reference columns from joined tables:

```typescript
honey.get({
  resource: 'posts',
  fields: ['posts.id', 'posts.title', 'users.name'],
  filter: {
    'users.role': { operator: '=', value: 'string' }
  },
  joins: [
    {
      table: 'users',
      type: 'inner',
      on: { left: 'posts.author_id', right: 'users.id' },
      alias: 'author'
    }
  ]
});
```

---

## Next Steps

- [Joins](joins.md) — Learn about SQL joins in detail
- [Middleware](middleware.md) — Add authentication to filter values
- [Response Processing](response-processing.md) — Transform filtered results
