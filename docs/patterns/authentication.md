# Authentication Pattern

This pattern shows how to implement JWT-based authentication with HoneyJS.

## Complete Auth Middleware

```typescript
import { Middleware, HttpError, handleHttpError } from '@chinaza/honey';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

interface AuthUser {
  id: number;
  email: string;
  role: string;
}

// Typed transit for passing user between middleware and controllers
const userTransit = createReqTransit<AuthUser>('currentUser');

export const authMiddleware: Middleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return handleHttpError(new HttpError('Authentication required', 401), res);
  }

  const token = authHeader.split(' ')[1];

  try {
    const user = jwt.verify(token, JWT_SECRET) as AuthUser;
    userTransit.inject(req, user);
    next();
  } catch (error) {
    return handleHttpError(new HttpError('Invalid or expired token', 401), res);
  }
};
```

## Applying Auth to Endpoints

### Protect Specific Endpoints

```typescript
// Only create and update require auth
honey.create({
  resource: 'posts',
  params: { title: 'string', content: 'string' },
  message: 'Post created',
  middleware: [authMiddleware]
});

honey.updateById({
  resource: 'posts',
  params: { title: 'replace', content: 'replace' },
  message: 'Post updated',
  middleware: [authMiddleware]
});

// List and get are public
honey.get({ resource: 'posts', fields: ['id', 'title', 'created_at'] });
honey.getById({ resource: 'posts', fields: ['id', 'title', 'created_at'] });
```

### Protect All Endpoints

```typescript
// Add globally - applies to all routes
honey.addMiddleware([authMiddleware]);
```

## Role-Based Access Control

```typescript
import { Middleware, HttpError, handleHttpError } from '@chinaza/honey';

export const roleMiddleware = (...roles: string[]): Middleware => {
  return (req, res, next) => {
    const user = userTransit.extract(req, null);

    if (!user) {
      return handleHttpError(new HttpError('Authentication required', 401), res);
    }

    if (!roles.includes(user.role)) {
      return handleHttpError(new HttpError('Insufficient permissions', 403), res);
    }

    next();
  };
};

// Admin-only endpoint
honey.delete({
  resource: 'posts',
  message: 'Post deleted',
  middleware: [authMiddleware, roleMiddleware('admin')]
});

// Admin or editor
honey.updateById({
  resource: 'posts',
  params: { title: 'replace', content: 'replace' },
  message: 'Post updated',
  middleware: [authMiddleware, roleMiddleware('admin', 'editor')]
});
```

## Owner-Only Access

```typescript
import { Middleware, HttpError, handleHttpError } from '@chinaza/honey';

export const ownerMiddleware: Middleware = (req, res, next) => {
  const user = userTransit.extract(req, null);
  const postId = parseInt(req.params.id, 10);

  if (!user) {
    return handleHttpError(new HttpError('Authentication required', 401), res);
  }

  // Check if the post belongs to the user (via filter in the CRUD call)
  next();
};

honey.updateById({
  resource: 'posts',
  params: { title: 'replace', content: 'replace' },
  message: 'Post updated',
  middleware: [authMiddleware, ownerMiddleware],
  filter: {
    author_id: { operator: '=', overrideValue: (req) => userTransit.extract(req, null)?.id }
  }
});
```

## Login Endpoint (Custom Route)

```typescript
import Joi from 'joi';
import { validateRequestData } from '@chinaza/honey';

// Custom login route
honey.routes.post('/auth/login', async (req, res) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(422).json({ message: error.message });
  }

  const { email, password } = req.body;

  // Find user and verify password
  const user = await User.findOne({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // Generate token
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});
```

## Next Steps

- [Relationships Pattern](relationships.md) — Working with related data
- [Error Handling Pattern](error-handling.md) — Error handling patterns
