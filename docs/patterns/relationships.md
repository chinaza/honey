# Relationships Pattern

This pattern shows how to work with related data using joins and nested responses.

## One-to-One Relationship

```typescript
honey.getById({
  resource: 'posts',
  fields: ['posts.id', 'posts.title', 'users.name', 'users.email'],
  joins: [
    {
      table: 'users',
      type: 'left',
      on: { left: 'posts.author_id', right: 'users.id' },
      alias: 'author'
    }
  ],
  processResponseData: async (data) => {
    // Flatten nested data
    return {
      id: data.id,
      title: data.title,
      author: {
        name: data['author.name'],
        email: data['author.email']
      }
    };
  }
});
```

## One-to-Many Relationship

```typescript
honey.getById({
  resource: 'users',
  fields: ['users.id', 'users.name', 'posts.title'],
  joins: [
    {
      table: 'posts',
      type: 'left',
      on: { left: 'users.id', right: 'posts.author_id' }
    }
  ],
  processResponseData: async (data, req) => {
    // Group posts by user (in case of multiple rows from join)
    const userId = data.id;
    const allPosts = await runDbQuery(
      'SELECT id, title, created_at FROM posts WHERE author_id = $1 ORDER BY created_at DESC',
      { type: QueryTypes.SELECT, replacements: [userId] }
    );

    return {
      id: userId,
      name: data.name,
      posts: allPosts
    };
  }
});
```

## Many-to-Many Relationship

```typescript
honey.get({
  resource: 'users',
  fields: ['users.id', 'users.name', 'categories.name'],
  joins: [
    {
      table: 'user_categories',
      type: 'inner',
      on: { left: 'users.id', right: 'user_categories.user_id' }
    },
    {
      table: 'categories',
      type: 'inner',
      on: { left: 'user_categories.category_id', right: 'categories.id' }
    }
  ]
});
```

## Nested Response with Custom Processing

```typescript
honey.getById({
  resource: 'orders',
  fields: ['orders.id', 'orders.total', 'customers.name', 'products.name'],
  joins: [
    {
      table: 'customers',
      type: 'inner',
      on: { left: 'orders.customer_id', right: 'customers.id' }
    },
    {
      table: 'order_items',
      type: 'inner',
      on: { left: 'orders.id', right: 'order_items.order_id' }
    },
    {
      table: 'products',
      type: 'inner',
      on: { left: 'order_items.product_id', right: 'products.id' }
    }
  ],
  processResponseData: async (data) => {
    // Restructure flat join result into nested object
    const products = data['products.name']
      ? data['products.name'].split(',').map((name: string, i: number) => ({
          name,
          price: data[`products.price_${i}`]
        }))
      : [];

    return {
      id: data.id,
      total: data.total,
      customer: {
        name: data['customers.name']
      },
      items: products
    };
  }
});
```

## Using Dot-Notation in Filters with Joins

```typescript
honey.get({
  resource: 'posts',
  fields: ['posts.id', 'posts.title', 'users.email'],
  filter: {
    // Filter on joined table column
    'users.role': { operator: '=', value: 'string' },
    // Filter on main table
    'posts.published': { operator: '=', value: 'boolean' }
  },
  joins: [
    {
      table: 'users',
      type: 'inner',
      on: { left: 'posts.author_id', right: 'users.id' }
    }
  ]
});
```

## Custom Query for Complex Relationships

For complex relationship queries, use `honey.query()`:

```typescript
honey.query({
  resource: 'user-stats',
  query: (knex) => {
    return knex('users as u')
      .select([
        'u.id',
        'u.name',
        knex.raw('COUNT(DISTINCT p.id) as post_count'),
        knex.raw('COUNT(DISTINCT c.id) as comment_count')
      ])
      .leftJoin('posts as p', 'u.id', 'p.author_id')
      .leftJoin('comments as c', 'u.id', 'c.user_id')
      .groupBy('u.id', 'u.name');
  },
  pathOverride: '/stats/users'
});
```

## Next Steps

- [Authentication Pattern](authentication.md) — Protecting relationship endpoints
- [Error Handling Pattern](error-handling.md) — Handling relationship errors
