# HoneyJS

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >= 20.9.0](https://img.shields.io/badge/node-%3E%3D20.9.0-brightgreen.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://typescriptlang.org)

A TypeScript-based Node.js declarative library for building RESTful APIs with seamless PostgreSQL integration via Sequelize ORM. HoneyJS streamlines creating, reading, updating, deleting, and upserting data with a focus on simplicity and reusability.

## Quick Start

```bash
npm install @chinaza/honey
```

```typescript
import { createHoney } from '@chinaza/honey';

const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

honey.get({ resource: 'users', fields: ['id', 'name', 'email'] });
honey.getById({ resource: 'users', fields: ['id', 'name', 'email'] });
honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string' },
  message: 'User created'
});
honey.updateById({
  resource: 'users',
  params: { name: 'replace', email: 'replace' },
  message: 'User updated'
});
honey.deleteById({ resource: 'users', message: 'User deleted' });

honey.startServer();
```

Your API is available at `http://localhost:3000/api/users`.

## Documentation

Comprehensive documentation is available in the [`docs/`](docs/) folder:

### Getting Started
- [Installation & Setup](docs/getting-started/README.md) — Prerequisites, installation, first server
- [Configuration](docs/getting-started/configuration.md) — Database connection, environment variables, metadata

### Guides
- [CRUD Operations](docs/guide/crud-operations.md) — Complete guide to create, read, update, delete, upsert operations
- [Filtering](docs/guide/filtering.md) — Query filters, presets, operators, value types
- [Joins](docs/guide/joins.md) — SQL joins, dot-notation field references
- [Middleware](docs/guide/middleware.md) — Request middleware, exit middleware, validation
- [Response Processing](docs/guide/response-processing.md) — Transforming responses, error handling
- [Pagination](docs/guide/pagination.md) — Page/limit parameters, response shapes

### API Reference
- [createHoney()](docs/api-reference/createhoney.md) — Factory function signature
- [Honey Instance](docs/api-reference/honey-instance.md) — startServer(), addMiddleware(), db, routes
- [CRUD Methods Reference](docs/api-reference/crud-methods.md) — Quick-reference table
- [Database Utilities](docs/api-reference/database-utilities.md) — defineModel, runDbQuery, createModel, getKnex
- [Helpers](docs/api-reference/helpers.md) — HttpError, validateRequestData, createReqTransit

### Patterns
- [Authentication](docs/patterns/authentication.md) — JWT auth middleware, protected routes
- [Relationships](docs/patterns/relationships.md) — Working with related data, nested responses
- [Error Handling](docs/patterns/error-handling.md) — Error patterns, custom error responses

### Migration & Setup
- [Database Setup](docs/migration/index.md) — Model definition, table creation, migrations

## Features

- **Declarative API Definition** — Define REST endpoints with simple configuration objects
- **Full CRUD Support** — Built-in controllers for create, read, update, delete, and upsert operations
- **Bulk Create** — Insert multiple records in a single request with `honey.bulkCreate()`
- **PostgreSQL Integration** — Seamless connection via Sequelize ORM
- **Query Building** — Flexible filtering, sorting, and pagination
- **Middleware Support** — Request and exit middleware for authentication, validation, logging
- **TypeScript Ready** — Full TypeScript support with comprehensive type definitions
- **Validation** — Built-in Joi request validation
- **Error Handling** — Consistent error handling with `HttpError`
- **Custom Queries** — Raw Knex queries via `honey.query()`

## Package Information

| Field | Value |
|-------|-------|
| Package | `@chinaza/honey` |
| Main | `dist/index.js` |
| Types | `dist/index.d.ts` |
| Engine | Node.js >= 20.9.0 |
| Database | PostgreSQL |
| ORM | Sequelize 6.x |
| Query Builder | Knex 3.x |
| Validation | Joi 17.x |

## Key Concepts

### URL Pattern Convention

All endpoints are prefixed with `/api` (configurable). The default URL patterns are:

| Method | HTTP | Default Path |
|--------|------|--------------|
| `honey.get()` | GET | `/api/{resource}` |
| `honey.getById()` | GET | `/api/{resource}/:id` |
| `honey.create()` | POST | `/api/{resource}` |
| `honey.bulkCreate()` | POST | `/api/{resource}/bulk` |
| `honey.updateById()` | PUT | `/api/{resource}/:id` |
| `honey.update()` | PUT | `/api/{resource}` |
| `honey.upsertById()` | PUT | `/api/{resource}/:id` |
| `honey.upsert()` | PUT | `/api/{resource}` |
| `honey.deleteById()` | DELETE | `/api/{resource}/:id` |
| `honey.delete()` | DELETE | `/api/{resource}/:id` |

### Parameter Types

**Create/Body:** `'string'`, `'number'`, `'boolean'`, `'json'`, `'@updatedAt'`

**Update:** `'replace'`, `'inc'`, `'dec'`, `'@updatedAt'`

**Filter values:** `'string'`, `'number'`, `'boolean'`, `'json'`, `'csv'`, `'as-is'`

## Examples

### Complete API with Authentication

```typescript
import { createHoney, Middleware } from '@chinaza/honey';

const honey = createHoney('3000', 'postgresql://localhost:5432/blog');

// Auth middleware (implementation omitted)
const authMiddleware: Middleware = (req, res, next) => { /* ... */ };

honey.get({
  resource: 'posts',
  fields: ['id', 'title', 'excerpt', 'created_at'],
  filter: { title: { operator: 'like', value: 'string' } },
  format: { sort: 'DESC', sortField: 'created_at' }
});

honey.create({
  resource: 'posts',
  params: { title: 'string', content: 'string', excerpt: 'string' },
  message: 'Post created',
  middleware: [authMiddleware]
});

honey.bulkCreate({
  resource: 'posts',
  params: { title: 'string', content: 'string' },
  message: 'Posts created',
  middleware: [authMiddleware]
});

honey.updateById({
  resource: 'posts',
  params: { title: 'replace', content: 'replace' },
  message: 'Post updated',
  middleware: [authMiddleware]
});

honey.deleteById({
  resource: 'posts',
  message: 'Post deleted',
  middleware: [authMiddleware]
});

honey.startServer();
```

### Custom Routes

```typescript
const honey = createHoney('3000', 'postgresql://localhost:5432/app');

// HoneyJS declarative endpoints
honey.get({ resource: 'products', fields: ['id', 'name', 'price'] });

// Custom Express routes
honey.routes.get('/stats/dashboard', async (req, res) => {
  const stats = await calculateDashboardStats();
  res.json(stats);
});

honey.startServer();
```

## Resources

- [Full Documentation](docs/README.md) — Comprehensive API reference and guides
- [Example Repository](https://github.com/chinaza/honey-example) — Complete working example
- [Changelog](CHANGELOG.md) — Version history

## Support

For issues or questions, please [open an issue](https://github.com/chinaza/honey/issues) on GitHub.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
