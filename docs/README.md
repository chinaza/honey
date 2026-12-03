# HoneyJS Documentation

Welcome to the comprehensive HoneyJS documentation. This library is a TypeScript-based Node.js declarative framework for building RESTful APIs with seamless PostgreSQL integration via Sequelize ORM.

## Quick Navigation

### Getting Started
- [Installation & Prerequisites](getting-started/README.md) — Setup, dependencies, first server
- [Configuration](getting-started/configuration.md) — Database connection, environment variables, metadata options

### Guides
- [CRUD Operations](guide/crud-operations.md) — Complete guide to create, read, update, delete, upsert, and bulk operations
- [Filtering](guide/filtering.md) — Query filters, filter presets, operators, value types, locations
- [Joins](guide/joins.md) — SQL joins, dot-notation field references, aliased tables
- [Middleware](guide/middleware.md) — Request middleware, exit middleware, validation, authentication patterns
- [Response Processing](guide/response-processing.md) — Transforming responses, error handling, custom data processing
- [Pagination](guide/pagination.md) — Page/limit parameters, response shapes, meta information

### API Reference
- [createHoney()](api-reference/createhoney.md) — Factory function signature and options
- [Honey Instance](api-reference/honey-instance.md) — startServer(), addMiddleware(), db, routes
- [CRUD Methods Reference](api-reference/crud-methods.md) — Quick-reference table for all CRUD methods
- [Database Utilities](api-reference/database-utilities.md) — defineModel, runDbQuery, createModel, getKnex
- [Helpers](api-reference/helpers.md) — HttpError, handleHttpError, validateRequestData, createReqTransit

### Patterns
- [Authentication](patterns/authentication.md) — JWT auth middleware, protected routes
- [Relationships](patterns/relationships.md) — Working with related data, nested responses
- [Error Handling](patterns/error-handling.md) — Error patterns, custom error responses

### Migration & Setup
- [Database Setup](migration/index.md) — Model definition, table creation, migrations

---

## Package Information

| Field | Value |
|-------|-------|
| Package Name | `@chinaza/honey` |
| Minimum Node.js | 20.9.0 |
| Database | PostgreSQL |
| ORM | Sequelize 6.x |
| Query Builder | Knex 3.x |
| Validation | Joi 17.x |
| License | MIT |

## Installation

```bash
# Using npm
npm install @chinaza/honey

# Using yarn
yarn add @chinaza/honey
```

## Minimal Example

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

Your API will be available at `http://localhost:3000/api/users`.

## Table of Contents Overview

```
docs/
  README.md                          <- You are here (entry point)
  getting-started/
    README.md                        <- Quick start guide
    configuration.md                 <- Configuration options
  guide/
    crud-operations.md               <- CRUD operations deep dive
    filtering.md                     <- Query filtering
    joins.md                         <- SQL joins
    middleware.md                    <- Middleware system
    response-processing.md           <- Response transformation
    pagination.md                    <- Pagination
  api-reference/
    createhoney.md                   <- createHoney() API
    honey-instance.md                <- Honey instance methods
    crud-methods.md                  <- CRUD method reference table
    database-utilities.md            <- Database utilities
    helpers.md                       <- Helper functions and types
  patterns/
    authentication.md                <- Auth patterns
    relationships.md                 <- Relationship patterns
    error-handling.md                <- Error handling patterns
  migration/
    index.md                         <- Database setup guide
```
