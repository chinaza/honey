# createHoney()

Creates a new HoneyJS instance with the specified configuration.

## Signature

```typescript
function createHoney(
  port: string | number,
  dbOptions: string | DBOptions,
  metadata?: Metadata
): Honey
```

## Parameters

### `port`

- **Type:** `string | number`
- **Required:** Yes
- **Default:** `'3000'` (from `process.env.PORT`)

The server port number. Can be passed as a string or number.

```typescript
// String
createHoney('3000', dbOptions);

// Number
createHoney(3000, dbOptions);

// From environment
createHoney(process.env.PORT || '3000', dbOptions);
```

### `dbOptions`

- **Type:** `string | DBOptions`
- **Required:** Yes

PostgreSQL connection configuration. Can be a connection string or an object.

#### Connection String

```typescript
createHoney('3000', 'postgresql://username:password@localhost:5432/database');
```

**Format:** `postgresql://[user]:[password]@[host]:[port]/[database]`

#### Configuration Object

```typescript
createHoney('3000', {
  host: 'localhost',
  port: 5432,
  user: 'username',
  password: 'password',
  database: 'mydb'
});
```

### `metadata` (Optional)

- **Type:** `Metadata`
- **Required:** No

Additional configuration options.

```typescript
interface Metadata {
  fallbackErrorMessage?: string;
  routePrefix?: string;
}
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `fallbackErrorMessage` | `string` | `"Not Found"` | Custom error message for 404 responses |
| `routePrefix` | `string` | `"/api"` | Prefix for all HoneyJS routes |

```typescript
const honey = createHoney('3000', dbOptions, {
  fallbackErrorMessage: 'Resource not found',
  routePrefix: '/v1'
});
```

## Return Value

Returns a `Honey` instance with all CRUD methods available.

## Example

```typescript
import { createHoney } from '@chinaza/honey';

// Minimal setup
const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

// With custom metadata
const honey = createHoney('3000', 'postgresql://localhost:5432/mydb', {
  routePrefix: '/api/v1',
  fallbackErrorMessage: 'The requested resource was not found'
});

// With configuration object
const honey = createHoney(3000, {
  host: 'db.example.com',
  port: 5432,
  user: 'app_user',
  password: 'secret',
  database: 'production_db'
}, {
  routePrefix: '/api'
});
```

## Next Steps

- [Honey Instance](honey-instance.md) — Learn about instance methods
- [CRUD Operations](../guide/crud-operations.md) — Start building endpoints
