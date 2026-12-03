# Middleware

HoneyJS supports two types of middleware: **request middleware** (runs before the controller) and **exit middleware** (runs after the response is sent).

## Request Middleware

Request middleware runs before the CRUD controller processes the request. It has access to `req`, `res`, and `next`.

### Route-Specific Middleware

Add middleware to a specific endpoint:

```typescript
const authMiddleware: Middleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

honey.create({
  resource: 'posts',
  params: { title: 'string', content: 'string' },
  message: 'Post created',
  middleware: [authMiddleware]
});
```

### Global Middleware

Add middleware to all routes:

```typescript
const loggerMiddleware: Middleware = (req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
};

honey.addMiddleware([loggerMiddleware]);
```

## Exit Middleware

Exit middleware runs **after** the response has been sent. It receives the response data as its first argument, making it ideal for audit logging, analytics, or post-response side effects.

```typescript
import { ExitMiddleware } from '@chinaza/honey';

const auditMiddleware: ExitMiddleware = (data, req, res, next) => {
  console.log(`Response sent for ${req.method} ${req.path}:`, data);
  next();
};

honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string' },
  message: 'User created',
  exitMiddleware: [auditMiddleware]
});
```

### Exit Middleware Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `data` | `any` | The response data sent to the client |
| `req` | `Request` | The Express request object |
| `res` | `Response` | The Express response object |
| `next` | `NextFunction` | Continue to next exit middleware |

### Default Exit Middleware

HoneyJS includes a default exit middleware that logs the response in non-production environments:

```typescript
const defaultExitMiddleware: ExitMiddleware = (data, req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    console.log('Response:', data);
  }
  next();
};
```

## Request Validation

HoneyJS includes built-in request validation using Joi:

```typescript
import { validateRequestData } from '@chinaza/honey';
import Joi from 'joi';

const userSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  age: Joi.number().integer().min(18)
});

honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string', age: 'number' },
  message: 'User created',
  middleware: [validateRequestData(userSchema)]
});
```

### `validateRequestData` Signature

```typescript
validateRequestData(
  schema,     // Joi ObjectSchema | ArraySchema
  location?,  // 'body' | 'params' | 'query' | 'headers' | 'cookies' (default: 'body')
  options?    // Joi ValidationOptions (default: { allowUnknown: true })
)
```

### Validation Locations

| Location | Description | Example |
|----------|-------------|---------|
| `'body'` | Request body (default) | `req.body` |
| `'params'` | URL parameters | `req.params` |
| `'query'` | Query string | `req.query` |
| `'headers'` | Request headers | `req.headers` |
| `'cookies'` | Cookies | `req.cookies` |

### Validation Example with Custom Location

```typescript
const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});

honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  middleware: [validateRequestData(querySchema, 'query')]
});
```

## Typed Request Transit

For passing data between middleware and controllers safely, use `createReqTransit`:

```typescript
import { createReqTransit } from '@chinaza/honey';

// Create a typed transit for passing data between middleware and controllers
const userTransit = createReqTransit<User>('currentUser');

// In middleware
const authMiddleware: Middleware = (req, res, next) => {
  const user = verifyToken(req.headers.authorization);
  userTransit.inject(req, user);
  next();
};

// In processResponseData or exitMiddleware
honey.getById({
  resource: 'posts',
  fields: ['id', 'title'],
  middleware: [authMiddleware],
  processResponseData: (data, req) => {
    const user = userTransit.extract(req, null);
    return { ...data, viewedBy: user?.name };
  }
});
```

### Transit Methods

| Method | Parameters | Description |
|--------|------------|-------------|
| `inject(req, value)` | `Request`, `T` | Store a value on the request |
| `extract(req, defaultValue?)` | `Request`, `T?` | Retrieve a value from the request |

## Middleware Type Definitions

### Middleware

```typescript
type Middleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => void;
```

### ExitMiddleware

```typescript
type ExitMiddleware = (
  data: any,
  req: Request,
  res: Response,
  next: NextFunction
) => void;
```

## Combining Middleware

You can combine multiple middleware functions on a single route:

```typescript
honey.create({
  resource: 'posts',
  params: { title: 'string', content: 'string' },
  message: 'Post created',
  middleware: [
    authMiddleware,           // 1. Authenticate
    validateRequestData(schema), // 2. Validate
    rateLimiter              // 3. Rate limit
  ]
});
```

Middleware executes in the order it is provided.

## Next Steps

- [Authentication Pattern](../patterns/authentication.md) — Complete auth middleware examples
- [Response Processing](response-processing.md) — Transform responses with middleware data
- [Error Handling Pattern](../patterns/error-handling.md) — Error handling in middleware
