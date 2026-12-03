# Database Utilities

HoneyJS provides utilities for defining models and executing raw database queries.

## defineModel()

Defines a Sequelize model for a table.

```typescript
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
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  },
  {
    timestamps: false,
    tableName: 'app_users'
  }
);

export default User;
```

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `modelName` | `string` | Model name (used as table name by default) |
| `attributes` | `ModelAttributes` | Column definitions |
| `options` | `ModelOptions` | Optional Sequelize model options |

### Returns

`ModelStatic<Model>` — The Sequelize model class.

## createModel()

Creates or retrieves a named model singleton. Unlike `defineModel`, this caches models by name and reuses them across calls.

```typescript
import { createModel, DataTypes } from '@chinaza/honey';

const Post = createModel('posts', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: DataTypes.STRING,
  content: DataTypes.TEXT,
  published: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
});
```

### Parameters

Same as `defineModel()`.

### Returns

`ModelStatic<Model>` — The cached or newly created model.

## runDbQuery()

Executes a raw SQL query against the database.

```typescript
import { runDbQuery, QueryTypes } from '@chinaza/honey';

// Select query
const users = await runDbQuery(
  'SELECT id, name, email FROM users WHERE active = true',
  { type: QueryTypes.SELECT }
);

// Count query
const count = await runDbQuery(
  'SELECT COUNT(*) as total FROM posts',
  { type: QueryTypes.SELECT }
);

// Insert/Update/Delete (no result)
await runDbQuery(
  'DELETE FROM sessions WHERE expired_at < NOW()',
  { type: QueryTypes.DELETE }
);
```

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `query` | `string` | SQL query string |
| `params` | `QueryOptions` | Optional query options |

### Query Types

```typescript
import { QueryTypes } from '@chinaza/honey';

// Available types:
QueryTypes.SELECT      // Returns rows
QueryTypes.INSERT      // Returns inserted records
QueryTypes.UPDATE      // Returns updated records
QueryTypes.DELETE      // Returns deleted records
QueryTypes.RAW         // Returns raw result
QueryTypes.UPSERT      // Returns upserted records
```

## getKnex()

Returns a Knex query builder instance configured for the same database. Useful for complex queries that go beyond Sequelize capabilities.

```typescript
import { getKnex } from '@chinaza/honey';
import Knex from 'knex';

const knex = getKnex();

// Complex aggregation
const stats = await knex('posts')
  .select('author_id')
  .count('* as total')
  .sum('views as total_views')
  .groupBy('author_id')
  .orderBy('total_views', 'desc');
```

> **Note:** The Knex instance is configured with `pool: { min: 0, max: 0 }` and shares the connection with Sequelize. Do not use it for long-running connections.

## Re-exported Sequelize Types

All Sequelize types are re-exported from the package:

```typescript
import {
  DataTypes,
  Model,
  Op,
  QueryTypes,
  Sequelize,
  WhereOptions,
  ModelAttributes,
  ModelOptions,
  ModelStatic
} from '@chinaza/honey';
```

## Complete Example

```typescript
import {
  createHoney,
  defineModel,
  createModel,
  runDbQuery,
  getKnex,
  QueryTypes,
  DataTypes
} from '@chinaza/honey';

// Define a model
const User = defineModel('users', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, unique: true }
});

// Create/retrieve a cached model
const Post = createModel('posts', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: DataTypes.STRING,
  author_id: DataTypes.INTEGER
});

// Run raw query
async function getActiveUsers() {
  return runDbQuery(
    'SELECT * FROM users WHERE active = true',
    { type: QueryTypes.SELECT }
  );
}

// Use Knex for complex queries
async function getUserStats() {
  const knex = getKnex();
  return knex('posts')
    .select('author_id')
    .count('* as post_count')
    .groupBy('author_id');
}

// Use in HoneyJS
const honey = createHoney('3000', 'postgresql://localhost:5432/mydb');

honey.get({
  resource: 'users',
  fields: ['id', 'name', 'email'],
  processResponseData: async (data) => {
    // Use raw query to enrich data
    const posts = await runDbQuery(
      'SELECT COUNT(*) as post_count FROM posts WHERE author_id = $1',
      { type: QueryTypes.SELECT, replacements: [data.id] }
    );
    return { ...data, post_count: posts[0]?.post_count || 0 };
  }
});

honey.startServer();
```

## Next Steps

- [Helpers](helpers.md) — Error handling, validation, transit utilities
- [Database Setup](../migration/index.md) — Model definition and table creation guide
