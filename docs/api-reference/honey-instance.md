# Honey Instance

The Honey instance returned by [`createHoney()`](createhoney.md) provides methods for starting the server, adding middleware, and accessing the database.

## Properties

### `honey.db`

Returns the underlying Sequelize instance for direct database access.

```typescript
const sequelize = honey.db;

// Use Sequelize directly
await sequelize.query('SELECT * FROM users WHERE active = true');
await sequelize.authenticate();
```

### `honey.routes`

Returns the Express router instance for adding custom routes.

```typescript
// Access the Express router
const router = honey.routes;

// Add custom routes
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

router.post('/custom-endpoint', async (req, res) => {
  // Custom logic
  res.json({ message: 'Done' });
});
```

## Methods

### `honey.startServer()`

Starts the HTTP server.

```typescript
honey.startServer();
```

The server listens on the port specified in `createHoney()`.

### `honey.addMiddleware(middleware[])`

Adds global middleware to all routes.

```typescript
import { Middleware } from '@chinaza/honey';

const loggerMiddleware: Middleware = (req, res, next) => {
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
};

honey.addMiddleware([loggerMiddleware]);
```

Multiple middleware functions can be added:

```typescript
honey.addMiddleware([
  loggerMiddleware,
  corsMiddleware,
  rateLimiter
]);
```

## Complete Example

```typescript
import { createHoney, Middleware } from '@chinaza/honey';

const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

// Add global middleware
const authMiddleware: Middleware = (req, res, next) => {
  // Authentication logic
  next();
};

honey.addMiddleware([authMiddleware]);

// Define CRUD endpoints
honey.get({ resource: 'users', fields: ['id', 'name', 'email'] });
honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string' },
  message: 'User created'
});

// Add custom route
honey.routes.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Access database directly
async function getAdminCount() {
  const [results] = await honey.db.query('SELECT COUNT(*) as count FROM users WHERE role = \'admin\'');
  return results;
}

// Start the server
honey.startServer();
```

## Next Steps

- [CRUD Methods Reference](crud-methods.md) — Complete CRUD method signatures
- [Database Utilities](database-utilities.md) — Model definition and query utilities
- [Helpers](helpers.md) — Error handling, validation, transit utilities
