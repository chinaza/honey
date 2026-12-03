# CRUD Operations

HoneyJS provides declarative methods for all standard REST operations. Each method automatically registers an Express route with the appropriate HTTP verb.

## Quick Reference Table

| Method | HTTP Method | Default Path | Body Required | Description |
|--------|-------------|--------------|---------------|-------------|
| `honey.get()` | GET | `/{resource}` | No | List resources with filtering/pagination |
| `honey.getById()` | GET | `/{resource}/:id` | No | Get single resource by identifier |
| `honey.create()` | POST | `/{resource}` | Yes | Create new resource |
| `honey.bulkCreate()` | POST | `/{resource}/bulk` | Yes (array) | Create multiple resources at once |
| `honey.updateById()` | PUT | `/{resource}/:id` | Yes | Update resource by identifier |
| `honey.update()` | PUT | `/{resource}` | Yes | Update all matching resources |
| `honey.upsertById()` | PUT | `/{resource}/:id` | Yes | Insert or update by identifier |
| `honey.upsert()` | PUT | `/{resource}` | Yes | Insert or update by conflict target |
| `honey.deleteById()` | DELETE | `/{resource}/:id` | No | Delete resource by identifier |
| `honey.delete()` | DELETE | `/{resource}/:id` | No | Delete matching resources |
| `honey.query()` | GET | `/{resource}` | No | Custom Knex query |

> **Note:** All paths can be overridden using `pathOverride`. The route prefix (default: `/api`) is prepended automatically.

---

## Reading Data

### `honey.get()` — List Resources

Retrieves a list of resources with optional filtering, sorting, and pagination.

```typescript
honey.get({
  resource: 'posts',
  fields: ['id', 'title', 'author_id', 'created_at'],
  filter: {
    title: { operator: 'like', value: 'string' },
    published: { operator: '=', value: 'boolean' }
  },
  format: { sort: 'DESC', sortField: 'created_at' }
});
```

**Request:** `GET /api/posts?title=hello&published=true&page=1&limit=10`

**Response:**
```json
{
  "data": [
    { "id": 1, "title": "Hello World", "author_id": 1, "created_at": "2024-01-01T00:00:00.000Z" }
  ],
  "meta": {
    "pagination": {
      "total": 1,
      "pageSize": 10,
      "page": 1,
      "pageCount": 1
    }
  }
}
```

**Options:**

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `resource` | `string` | Yes | — | Resource name (used in URL) |
| `fields` | `string[]` | Yes | — | Fields to return in response |
| `filter` | `GetQueryFilter` | No | — | Query filters |
| `format` | `{ sort, sortField }` | No | — | Sorting configuration |
| `joins` | `Join[]` | No | — | SQL joins |
| `filterPresets` | `Record<string, FilterPreset>` | No | — | Named filter presets |
| `pathOverride` | `string` | No | `/{resource}` | Custom route path |
| `methodOverride` | `string` | No | `'get'` | HTTP method override |
| `middleware` | `Middleware[]` | No | `[]` | Route-specific middleware |
| `exitMiddleware` | `ExitMiddleware[]` | No | `[defaultExitMiddleware]` | Post-response middleware |
| `processResponseData` | `(data, req) => any` | No | — | Transform response data |
| `processErrorResponse` | `(err) => Error` | No | — | Customize error response |
| `table` | `string` | No | `resource` | Database table name |
| `shouldErrorOnNotFound` | `boolean` | No | `true` | Return 404 if no results |

---

### `honey.getById()` — Get Single Resource

Retrieves a single resource by its identifier.

```typescript
honey.getById({
  resource: 'posts',
  fields: ['id', 'title', 'content', 'author_id', 'created_at'],
  idField: 'slug', // Use slug instead of id
  filter: {
    published: { operator: '=', overrideValue: true }
  }
});
```

**Request:** `GET /api/posts/my-post-slug`

> **Note:** When `idField` is set to something other than `'id'`, the URL path uses that field value (e.g., `/api/posts/my-post-slug` instead of `/api/posts/1`).

---

## Creating Data

### `honey.create()` — Create Single Resource

Creates a new resource record.

```typescript
honey.create({
  resource: 'posts',
  params: {
    title: 'string',
    content: 'string',
    author_id: 'number',
    published: 'boolean',
    metadata: 'json',
    created_at: '@updatedAt'
  },
  message: 'Post created successfully'
});
```

**Request:** `POST /api/posts`
```json
{
  "title": "Hello World",
  "content": "My first post",
  "author_id": 1,
  "published": true,
  "metadata": { "tags": ["hello"] },
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

**Response:**
```json
{
  "message": "Post created successfully",
  "data": { "id": 42 }
}
```

### `honey.bulkCreate()` — Create Multiple Resources

Creates multiple records in a single request. The request body must be an **array** of objects.

```typescript
honey.bulkCreate({
  resource: 'posts',
  params: {
    title: 'string',
    content: 'string',
    author_id: 'number'
  },
  message: 'Posts created successfully'
});
```

**Request:** `POST /api/posts/bulk`
```json
[
  { "title": "Post One", "content": "Content one", "author_id": 1 },
  { "title": "Post Two", "content": "Content two", "author_id": 1 }
]
```

**Response:**
```json
{
  "message": "Posts created successfully",
  "data": { "ids": [42, 43] }
}
```

---

## Updating Data

### `honey.updateById()` — Update by Identifier

Updates a single resource by its identifier.

```typescript
honey.updateById({
  resource: 'posts',
  params: {
    title: 'replace',      // Replace the value
    views: 'inc',          // Increment by 1
    likes: 'dec',          // Decrement by 1
    updated_at: '@updatedAt' // Set to current timestamp
  },
  message: 'Post updated successfully'
});
```

**Request:** `PUT /api/posts/42`
```json
{
  "title": "Updated Title",
  "views": "inc",
  "likes": "dec",
  "updated_at": "@updatedAt"
}
```

> **Note:** For `'inc'` and `'dec'`, you can also pass a numeric value in the request body to increment/decrement by that amount: `{"views": {"op": "inc", "value": 5}}`

### `honey.update()` — Update Matching Resources

Updates all resources matching the filter criteria. **The `filter` option is required** to prevent unintended bulk updates.

```typescript
honey.update({
  resource: 'posts',
  params: {
    published: 'replace',
    updated_at: '@updatedAt'
  },
  filter: {
    author_id: { operator: '=', value: 'number' }
  },
  message: 'Posts updated successfully'
});
```

**Request:** `PUT /api/posts`
```json
{
  "published": true,
  "updated_at": "@updatedAt"
}
```

> **Warning:** This updates ALL records matching the filter. Always provide a restrictive `filter`.

---

## Upserting Data

### `honey.upsertById()` — Upsert by Identifier

Inserts a new record or updates the existing one based on the identifier.

```typescript
honey.upsertById({
  resource: 'posts',
  params: {
    title: 'replace',
    content: 'replace',
    updated_at: '@updatedAt'
  },
  message: 'Post upserted successfully',
  idField: 'id',
  doNothingOnConflict: false // true = return existing on conflict, false = update
});
```

After an upsert, `req.isInsert` is set to `true` for INSERT operations or `false` for UPDATE operations. This flag is accessible in `processResponseData` and `exitMiddleware`:

```typescript
honey.upsertById({
  resource: 'posts',
  params: { title: 'replace', content: 'replace' },
  message: 'Post upserted',
  idField: 'id',
  processResponseData: (data, req) => {
    return { ...data, wasInserted: req.isInsert };
  }
});
```

### `honey.upsert()` — Upsert with Conflict Target

Upserts based on a custom conflict target (array of columns).

```typescript
honey.upsert({
  resource: 'posts',
  params: {
    title: 'replace',
    content: 'replace',
    slug: 'replace',
    updated_at: '@updatedAt'
  },
  message: 'Post upserted successfully',
  conflictTarget: ['slug'] // Check for conflicts on 'slug' column
});
```

---

## Deleting Data

### `honey.deleteById()` — Delete by Identifier

Deletes a single resource by its identifier.

```typescript
honey.deleteById({
  resource: 'posts',
  message: 'Post deleted successfully'
});
```

**Request:** `DELETE /api/posts/42`

**Response:**
```json
{
  "message": "Post deleted successfully"
}
```

### `honey.delete()` — Delete Matching Resources

Deletes all resources matching the filter criteria. The default path includes `/:id`, so use `pathOverride` for true bulk delete.

```typescript
honey.delete({
  resource: 'posts',
  filter: {
    author_id: { operator: '=', value: 'number' }
  },
  message: 'Posts deleted successfully',
  pathOverride: '/posts/bulk-delete' // Override for true bulk delete
});
```

> **Note:** The source code default path for `honey.delete()` is `/${resource}/:id`. To perform a true bulk delete without an ID in the path, you must provide `pathOverride`.

---

## Custom Queries

### `honey.query()` — Raw Knex Query

For complex queries beyond standard CRUD operations.

```typescript
honey.query({
  resource: 'stats',
  methodOverride: 'get',
  query: (knex, req) => {
    return knex('posts')
      .select('author_id')
      .count('id as post_count')
      .groupBy('author_id');
  },
  pathOverride: '/stats/posts'
});
```

**Request:** `GET /api/stats/posts?page=1&limit=10`

---

## Parameter Types

### Create/Body Parameter Types

| Type | Description | Example |
|------|-------------|---------|
| `'string'` | String value | `"Hello World"` |
| `'number'` | Number value | `42` |
| `'boolean'` | Boolean value | `true` |
| `'json'` | JSON field | `{"key": "value"}` |
| `'@updatedAt'` | Current timestamp | Automatically set to `new Date()` |

### Update Parameter Types

| Type | Description | Example |
|------|-------------|---------|
| `'replace'` | Replace existing value | `"New Title"` |
| `'inc'` | Increment numeric value | `1` (increments by 1) |
| `'dec'` | Decrement numeric value | `1` (decrements by 1) |
| `'@updatedAt'` | Current timestamp | Automatically set to `new Date()` |

---

## Next Steps

- [Filtering](filtering.md) — Learn about query filters and presets
- [Joins](joins.md) — Work with related tables
- [Middleware](middleware.md) — Add authentication and validation
- [Response Processing](response-processing.md) — Transform responses
