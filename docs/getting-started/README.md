# Getting Started with HoneyJS

This guide will help you get up and running with HoneyJS in minutes.

## Prerequisites

Before using HoneyJS, ensure you have:

- **Node.js** >= 20.9.0
- **PostgreSQL** database server running
- **TypeScript** (optional, but recommended for type safety)

## Installation

```bash
# Using npm
npm install @chinaza/honey

# Using yarn
yarn add @chinaza/honey
```

### Additional Dependencies

HoneyJS bundles its own dependencies, but you may need TypeScript types:

```bash
npm install -D @types/express @types/node
```

## Your First HoneyJS API

Create a file called `server.ts`:

```typescript
import { createHoney } from '@chinaza/honey';

// Initialize HoneyJS with port and database connection
const honey = createHoney(
  '3000',
  'postgresql://username:password@localhost:5432/mydb'
);

// Define a simple CRUD API for 'users' resource
honey.get({
  resource: 'users',
  fields: ['id', 'name', 'email', 'created_at']
});

honey.getById({
  resource: 'users',
  fields: ['id', 'name', 'email', 'created_at']
});

honey.create({
  resource: 'users',
  params: {
    name: 'string',
    email: 'string',
    created_at: '@updatedAt'
  },
  message: 'User created successfully'
});

honey.updateById({
  resource: 'users',
  params: {
    name: 'replace',
    email: 'replace'
  },
  message: 'User updated successfully'
});

honey.deleteById({
  resource: 'users',
  message: 'User deleted successfully'
});

// Start the server
honey.startServer();
```

### Run Your Server

```bash
# Using TypeScript
npx ts-node server.ts

# Using JavaScript (after compiling)
node server.js
```

Your API will be available at `http://localhost:3000/api/users`.

## Testing the API

Once the server is running, you can test the endpoints:

### List Users
```bash
curl http://localhost:3000/api/users
```

### Get Single User
```bash
curl http://localhost:3000/api/users/1
```

### Create User
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com"}'
```

### Update User
```bash
curl -X PUT http://localhost:3000/api/users/1 \
  -H "Content-Type: application/json" \
  -d '{"name": "Jane Doe"}'
```

### Delete User
```bash
curl -X DELETE http://localhost:3000/api/users/1
```

## Response Format

All HoneyJS endpoints return a consistent JSON response format:

### Success Response
```json
{
  "message": "User created successfully",
  "data": { "id": 1 }
}
```

### List/Paginated Response
```json
{
  "data": [
    { "id": 1, "name": "John Doe", "email": "john@example.com" }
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

### Error Response
```json
{
  "message": "User not found"
}
```

## Next Steps

- [Configuration](configuration.md) — Learn about database connection options and environment variables
- [CRUD Operations](../guide/crud-operations.md) — Deep dive into all CRUD operations
- [API Reference](../api-reference/createhoney.md) — Complete API documentation
