# Configuration

HoneyJS provides flexible configuration options for database connections, server settings, and runtime behavior.

## Database Connection

You can connect to your PostgreSQL database using either a connection string or a configuration object.

### Connection String (Recommended)

```typescript
import { createHoney } from '@chinaza/honey';

const honey = createHoney(
  '3000',
  'postgresql://username:password@localhost:5432/database'
);
```

**Connection string format:**
```
postgresql://[user]:[password]@[host]:[port]/[database]
```

### Configuration Object

```typescript
const honey = createHoney('3000', {
  host: 'localhost',
  port: 5432,
  user: 'username',
  password: 'password',
  database: 'mydb'
});
```

## Server Port

The port can be passed as a string or number:

```typescript
// String
const honey = createHoney('3000', dbOptions);

// Number
const honey = createHoney(3000, dbOptions);

// From environment variable
const honey = createHoney(process.env.PORT || '3000', dbOptions);
```

## Metadata Options

The third optional parameter allows you to configure additional behavior:

```typescript
import { createHoney } from '@chinaza/honey';
import type { Metadata } from '@chinaza/honey';

const metadata: Metadata = {
  fallbackErrorMessage: 'Resource not found',
  routePrefix: '/v1'
};

const honey = createHoney('3000', dbOptions, metadata);
```

### Metadata Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `fallbackErrorMessage` | `string` | `"Not Found"` | Custom error message for 404 responses |
| `routePrefix` | `string` | `"/api"` | Prefix for all HoneyJS routes |

With a custom prefix, your endpoints will be available at `/v1/users` instead of `/api/users`.

## Environment Variables

Create a `.env` file in your project root:

```env
PORT=3000
DB_URI=postgresql://username:password@localhost:5432/mydb
NODE_ENV=development
```

Then use environment variables when initializing HoneyJS:

```typescript
import { createHoney } from '@chinaza/honey';

const honey = createHoney(
  process.env.PORT || '3000',
  process.env.DB_URI
);
```

### Supported Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `"3000"` | Server port number |
| `DB_URI` | Yes | — | PostgreSQL connection string |
| `NODE_ENV` | No | `"development"` | Node environment (affects logging) |

## Built-in Defaults

HoneyJS automatically configures the following on startup:

| Feature | Default Value |
|---------|---------------|
| **CORS** | Enabled for all origins (`*`) with all methods and headers allowed |
| **Body parsing** | JSON and URL-encoded bodies up to 50MB |
| **Cookie parsing** | Enabled via `cookie-parser` |
| **Route prefix** | `/api` (configurable via `metadata.routePrefix`) |
| **Logging** | Response logging enabled in non-production environments |

## Environment-Specific Configuration

### Development

```typescript
const honey = createHoney(
  process.env.PORT || '3000',
  process.env.DEV_DB_URI,
  { routePrefix: '/api' }
);
```

### Production

```typescript
const honey = createHoney(
  process.env.PORT || '3000',
  process.env.PROD_DB_URI,
  {
    routePrefix: '/api',
    fallbackErrorMessage: 'An error occurred'
  }
);
```

## Next Steps

- [CRUD Operations](../guide/crud-operations.md) — Start building your API endpoints
- [Middleware](../guide/middleware.md) — Add authentication and validation
- [API Reference](../api-reference/createhoney.md) — Complete API documentation
