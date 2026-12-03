# Database Setup

This guide shows how to set up your PostgreSQL database tables using HoneyJS model utilities.

## Defining Models

Use `defineModel` or `createModel` to define your database schema:

### Using `defineModel`

```typescript
// models/User.ts
import { defineModel, DataTypes } from '@chinaza/honey';

const User = defineModel(
  'users',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password_hash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('admin', 'user', 'moderator'),
      defaultValue: 'user'
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  },
  {
    timestamps: false,
    tableName: 'users'
  }
);

export default User;
```

### Using `createModel` (Cached)

```typescript
// models/Post.ts
import { createModel, DataTypes } from '@chinaza/honey';

const Post = createModel(
  'posts',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    author_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    published: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  },
  {
    timestamps: false
  }
);

export default Post;
```

## Creating Tables

### Using Sequelize Sync (Development)

```typescript
import { createHoney } from '@chinaza/honey';
import User from './models/User';
import Post from './models/Post';

const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

// Sync all models to database (CREATE TABLE if not exists)
async function syncDatabase() {
  await honey.db.sync({ alter: true }); // alter: true modifies existing tables
  console.log('Database synchronized');
}

syncDatabase().catch(console.error);

honey.startServer();
```

> **Warning:** `sync({ alter: true })` should only be used in development. For production, use proper migrations.

### Using Raw SQL Migrations

```typescript
import { runDbQuery } from '@chinaza/honey';

async function migrate() {
  // Create users table
  await runDbQuery(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'user',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);

  // Create posts table
  await runDbQuery(`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      author_id UUID NOT NULL REFERENCES users(id),
      published BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);

  // Create indexes
  await runDbQuery('CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id)');
  await runDbQuery('CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(published)');

  console.log('Migrations completed');
}

migrate().catch(console.error);
```

## Seeding Data

```typescript
import { runDbQuery } from '@chinaza/honey';

async function seed() {
  // Insert default admin user
  await runDbQuery(`
    INSERT INTO users (id, name, email, password_hash, role)
    VALUES (
      '00000000-0000-0000-0000-000000000001',
      'Admin',
      'admin@example.com',
      '$2b$10$...', -- bcrypt hash
      'admin'
    )
    ON CONFLICT (id) DO NOTHING
  `);

  console.log('Seed data inserted');
}

seed().catch(console.error);
```

## Complete Setup Example

```typescript
import { createHoney } from '@chinaza/honey';
import User from './models/User';
import Post from './models/Post';

const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

async function initialize() {
  // Create tables
  await honey.db.sync({ force: false });

  console.log('Database ready');
}

initialize().catch(console.error);

// Define API endpoints
honey.get({ resource: 'users', fields: ['id', 'name', 'email'] });
honey.getById({ resource: 'users', fields: ['id', 'name', 'email'] });
honey.create({
  resource: 'users',
  params: { name: 'string', email: 'string', password: 'string' },
  message: 'User created'
});

honey.startServer();
```

## Data Types Reference

| Sequelize Type | PostgreSQL Type | Description |
|---------------|-----------------|-------------|
| `DataTypes.STRING` | `VARCHAR` | String (up to 255 chars) |
| `DataTypes.STRING(500)` | `VARCHAR(500)` | String with length |
| `DataTypes.TEXT` | `TEXT` | Unlimited text |
| `DataTypes.INTEGER` | `INTEGER` | 4-byte integer |
| `DataTypes.BIGINT` | `BIGINT` | 8-byte integer |
| `DataTypes.FLOAT` | `FLOAT` | Floating point |
| `DataTypes.DECIMAL` | `DECIMAL` | Exact decimal |
| `DataTypes.BOOLEAN` | `BOOLEAN` | True/false |
| `DataTypes.DATE` | `TIMESTAMP` | Date and time |
| `DataTypes.DATEONLY` | `DATE` | Date only |
| `DataTypes.UUID` | `UUID` | UUID v4 |
| `DataTypes.JSON` | `JSONB` | JSON data |
| `DataTypes.ARRAY(DataTypes.INTEGER)` | `INTEGER[]` | Array of integers |

## Next Steps

- [CRUD Operations](../guide/crud-operations.md) — Build API endpoints for your models
- [Configuration](../getting-started/configuration.md) — Configure database connections
