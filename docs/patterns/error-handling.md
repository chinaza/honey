# Error Handling Pattern

This pattern shows how to implement consistent error handling across your HoneyJS API.

## Using HttpError

```typescript
import { HttpError, handleHttpError } from '@chinaza/honey';

// In middleware
const authMiddleware = (req, res, next) => {
  if (!req.headers.authorization) {
    return handleHttpError(new HttpError('Authentication required', 401), res);
  }
  next();
};

// In processErrorResponse
honey.create({
  resource: 'users',
  params: { email: 'string', password: 'string' },
  message: 'User created',
  processErrorResponse: (err) => {
    if (err.message.includes('duplicate key')) {
      return new HttpError('Email already exists', 409);
    }
    if (err.message.includes('violates not-null')) {
      return new HttpError('Missing required field', 422);
    }
    return err;
  }
});
```

## Custom Error Response Format

```typescript
honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string' },
  message: 'User created',
  processErrorResponse: (err) => {
    // Return custom error structure
    return new HttpError(
      JSON.stringify({
        code: err.name || 'ERROR',
        message: err.message,
        timestamp: new Date().toISOString()
      }),
      500
    );
  }
});
```

## Global Error Handler via Middleware

```typescript
import { Middleware, HttpError, handleHttpError } from '@chinaza/honey';

// Add as global middleware (last in chain)
const errorHandler: Middleware = (err, req, res, next) => {
  // Note: This is Express error-handling format (4 params)
  const status = err instanceof HttpError ? err.status : 500;
  const message = err instanceof HttpError ? err.message : 'Internal server error';

  console.error(`[${status}] ${message}`, err);

  res.status(status).json({
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
};

// Add to global middleware (after other middleware)
honey.addMiddleware([errorHandler]);
```

## Validation Error Handling

```typescript
import { validateRequestData } from '@chinaza/honey';
import Joi from 'joi';

const userSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  age: Joi.number().integer().min(0).max(150)
});

honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string', age: 'number' },
  message: 'User created',
  middleware: [
    validateRequestData(userSchema, 'body', {
      details: true // Include validation details
    })
  ],
  processErrorResponse: (err) => {
    if (err instanceof HttpError && err.status === 422) {
      // Return structured validation errors
      return new HttpError(err.message, 422);
    }
    return err;
  }
});
```

## Database Error Handling

```typescript
honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string' },
  message: 'User created',
  processErrorResponse: (err) => {
    // Handle specific database errors
    if (err.message.includes('duplicate key')) {
      return new HttpError('A user with this email already exists', 409);
    }
    if (err.message.includes('null value')) {
      return new HttpError('Required field cannot be null', 422);
    }
    if (err.message.includes('foreign key')) {
      return new HttpError('Referenced record does not exist', 400);
    }
    return err;
  }
});
```

## Conditional Error Suppression

```typescript
// Return empty data instead of 404
honey.getById({
  resource: 'posts',
  fields: ['id', 'title'],
  shouldErrorOnNotFound: false // Returns { data: null } instead of 404
});
```

## Error Logging with Exit Middleware

```typescript
import { ExitMiddleware } from '@chinaza/honey';

const errorLogger: ExitMiddleware = (data, req, res, next) => {
  // Check if response indicates an error (status >= 400)
  // Note: At this point, the response has been sent
  // You can log based on data content
  if (data?.message && !data.message.includes('successfully')) {
    console.error(`Error response for ${req.method} ${req.path}:`, data);
  }
  next();
};

honey.create({
  resource: 'users',
  params: { name: 'string' },
  message: 'User created',
  exitMiddleware: [errorLogger]
});
```

## Next Steps

- [Authentication Pattern](authentication.md) — Auth error handling
- [Response Processing](../guide/response-processing.md) — Transforming error responses
