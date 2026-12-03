# Response Processing

HoneyJS provides hooks for transforming response data and customizing error responses.

## `processResponseData`

Transform the response data before it is sent to the client:

```typescript
honey.getById({
  resource: 'users',
  fields: ['id', 'name', 'email', 'role_id'],
  processResponseData: async (data, req) => {
    // Fetch related data
    const role = await fetchRoleById(data.role_id);

    // Transform response
    return {
      ...data,
      role: role.name,
      _links: {
        self: `/api/users/${data.id}`,
        posts: `/api/users/${data.id}/posts`
      }
    };
  }
});
```

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `data` | `any` | The raw response data from the database |
| `req` | `Request` | The Express request object (includes `isInsert` for upsert operations) |

### Return Value

Return the transformed data object. This becomes the `data` field in the API response.

## `processErrorResponse`

Customize error responses:

```typescript
honey.create({
  resource: 'users',
  params: { email: 'string', password: 'string' },
  message: 'User created',
  processErrorResponse: (err) => {
    if (err.message.includes('duplicate key')) {
      return new HttpError('Email already exists', 409);
    }
    return err;
  }
});
```

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `err` | `Error` | The error that occurred during the operation |

### Return Value

Return an `Error` (or `HttpError`) with the desired message and status code.

## Response Shapes

### List Response (`honey.get()`)

```json
{
  "data": [
    { "id": 1, "name": "John", "email": "john@example.com" }
  ],
  "meta": {
    "pagination": {
      "total": 100,
      "pageSize": 10,
      "page": 1,
      "pageCount": 10
    }
  }
}
```

### Single Resource Response (`honey.getById()`)

```json
{
  "data": {
    "id": 1,
    "name": "John",
    "email": "john@example.com"
  }
}
```

### Create Response (`honey.create()`)

The `data` field contains `{ id }` (the inserted record's ID) by default:

```json
{
  "message": "User created successfully",
  "data": {
    "id": 42
  }
}
```

### Bulk Create Response (`honey.bulkCreate()`)

The `data` field contains `{ ids }` (array of inserted record IDs):

```json
{
  "message": "Posts created successfully",
  "data": {
    "ids": [42, 43, 44]
  }
}
```

### Update Response (`honey.updateById()`, `honey.update()`)

```json
{
  "message": "Post updated successfully",
  "data": {
    "id": 42,
    "title": "Updated Title",
    "content": "Updated content"
  }
}
```

### Upsert Response (`honey.upsertById()`, `honey.upsert()`)

With custom processing:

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

**Response:**
```json
{
  "message": "Post upserted",
  "data": {
    "id": 42,
    "title": "New Title",
    "wasInserted": true
  }
}
```

### Delete Response (`honey.deleteById()`, `honey.delete()`)

```json
{
  "message": "Post deleted successfully"
}
```

## Error Response Format

All errors follow a consistent format:

```json
{
  "message": "User not found"
}
```

With HTTP status codes:

| Status | Description |
|--------|-------------|
| `400` | Bad request (invalid preset, validation error) |
| `401` | Unauthorized |
| `404` | Not found |
| `409` | Conflict (duplicate key) |
| `422` | Validation error |
| `500` | Internal server error |
| `503` | Database not ready |

## Using `req.isInsert` in Upsert Operations

After an upsert operation, `req.isInsert` indicates whether the operation was an INSERT (`true`) or UPDATE (`false`):

```typescript
honey.upsertById({
  resource: 'posts',
  params: { title: 'replace', content: 'replace' },
  message: 'Post upserted',
  idField: 'id',
  processResponseData: (data, req) => {
    return {
      ...data,
      action: req.isInsert ? 'created' : 'updated'
    };
  },
  exitMiddleware: [(data, req) => {
    // Log the action type
    console.log(`Post ${req.isInsert ? 'created' : 'updated'}:`, data.id);
  }]
});
```

## Next Steps

- [Error Handling Pattern](../patterns/error-handling.md) — Advanced error handling patterns
- [API Reference](../api-reference/crud-methods.md) — Complete method reference
