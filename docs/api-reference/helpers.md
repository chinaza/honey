# Helpers

HoneyJS provides utility functions and types for error handling, validation, and request transit.

## HttpError

A custom error class with an HTTP status code.

```typescript
import { HttpError } from '@chinaza/honey';

throw new HttpError('User not found', 404);
throw new HttpError('Email already exists', 409);
throw new HttpError('Validation failed', 422);
```

### Constructor

```typescript
class HttpError extends Error {
  constructor(message: string, status: number);
  status: number;
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `message` | `string` | Error message |
| `status` | `number` | HTTP status code |

## handleHttpError()

Handles error responses consistently.

```typescript
import { HttpError, handleHttpError } from '@chinaza/honey';

try {
  // Some operation
  if (!user) {
    throw new HttpError('User not found', 404);
  }
} catch (error) {
  handleHttpError(error, res);
}
```

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `err` | `HttpError` | The error to handle |
| `res` | `Response` | Express response object |

### Response Format

```json
{
  "message": "User not found"
}
```

## validateRequestData()

Creates a Joi-based validation middleware.

```typescript
import { validateRequestData } from '@chinaza/honey';
import Joi from 'joi';

const schema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  age: Joi.number().integer().min(18)
});

// Validate request body (default)
honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string', age: 'number' },
  message: 'User created',
  middleware: [validateRequestData(schema)]
});

// Validate query parameters
honey.get({
  resource: 'posts',
  fields: ['id', 'title'],
  middleware: [validateRequestData(querySchema, 'query')]
});
```

### Signature

```typescript
function validateRequestData(
  schema: ObjectSchema | ArraySchema,
  location?: 'body' | 'params' | 'query' | 'headers' | 'cookies',
  options?: ValidationOptions
): Middleware
```

### Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `schema` | `ObjectSchema \| ArraySchema` | — | Joi validation schema |
| `location` | `'body' \| 'params' \| 'query' \| 'headers' \| 'cookies'` | `'body'` | Where to validate |
| `options` | `ValidationOptions` | `{ allowUnknown: true }` | Joi validation options |

### Return Value

Returns a `Middleware` function.

## createReqTransit()

Creates a typed transit object for passing data between middleware and controllers.

```typescript
import { createReqTransit } from '@chinaza/honey';

// Create typed transit
const userTransit = createReqTransit<User>('currentUser');

// In middleware
const authMiddleware: Middleware = (req, res, next) => {
  const user = verifyToken(req.headers.authorization);
  userTransit.inject(req, user);
  next();
};

// In processResponseData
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

### Signature

```typescript
function createReqTransit<T>(key: string): {
  inject(req: Request, value: T): void;
  extract(req: Request, defaultValue?: T): T;
}
```

### Methods

| Method | Parameters | Returns | Description |
|--------|------------|---------|-------------|
| `inject()` | `Request`, `T` | `void` | Store value on request |
| `extract()` | `Request`, `T?` | `T` | Retrieve value from request |

## Type Exports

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

### Request

Extended Express Request with HoneyJS-specific properties:

```typescript
interface Request extends ExpressRequest {
  isInsert?: boolean;  // Set to true after upsert INSERT operations
}
```

### Metadata

```typescript
interface Metadata {
  fallbackErrorMessage?: string;
  routePrefix?: string;
}
```

## Complete Example

```typescript
import {
  createHoney,
  HttpError,
  handleHttpError,
  validateRequestData,
  createReqTransit,
  Middleware
} from '@chinaza/honey';
import Joi from 'joi';

// Typed transit for user data
const userTransit = createReqTransit<{ id: number; role: string }>('user');

// Auth middleware
const authMiddleware: Middleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return handleHttpError(new HttpError('Authentication required', 401), res);
  }
  try {
    const user = decodeToken(token);
    userTransit.inject(req, user);
    next();
  } catch (error) {
    return handleHttpError(new HttpError('Invalid token', 401), res);
  }
};

// Validation schema
const createSchema = Joi.object({
  name: Joi.string().min(1).required(),
  email: Joi.string().email().required()
});

const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string' },
  message: 'User created',
  middleware: [authMiddleware, validateRequestData(createSchema)],
  processErrorResponse: (err) => {
    if (err.message.includes('duplicate key')) {
      return new HttpError('Email already exists', 409);
    }
    return err;
  },
  processResponseData: (data, req) => {
    const user = userTransit.extract(req, null);
    return { ...data, createdBy: user?.id };
  }
});

honey.startServer();
```

## Next Steps

- [Error Handling Pattern](../patterns/error-handling.md) — Advanced error handling patterns
- [Authentication Pattern](../patterns/authentication.md) — Complete auth middleware examples
