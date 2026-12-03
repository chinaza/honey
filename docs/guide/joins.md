# Joins

HoneyJS supports SQL joins to fetch related data from multiple tables. Joins can be used with `honey.get()` and `honey.getById()`.

## Join Configuration

```typescript
honey.get({
  resource: 'posts',
  fields: ['posts.id', 'posts.title', 'users.name', 'categories.name'],
  joins: [
    {
      table: 'users',
      type: 'inner',
      on: {
        left: 'posts.author_id',
        right: 'users.id',
        operator: '='
      },
      alias: 'author'
    },
    {
      table: 'categories',
      type: 'left',
      on: {
        left: 'posts.category_id',
        right: 'categories.id'
      }
    }
  ]
});
```

## Join Types

| Type | SQL Keyword | Description |
|------|-------------|-------------|
| `'inner'` | `INNER JOIN` | Returns rows only when there's a match in both tables (default) |
| `'left'` | `LEFT JOIN` | Returns all rows from left table, matched rows from right |
| `'right'` | `RIGHT JOIN` | Returns all rows from right table, matched rows from left |
| `'full'` | `FULL JOIN` | Returns all rows when there's a match in either table |
| `'cross'` | `CROSS JOIN` | Cartesian product of both tables |

## Join Options

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `table` | `string` | Yes | — | Table to join |
| `type` | `'inner' \| 'left' \| 'right' \| 'full' \| 'cross'` | No | `'inner'` | Join type |
| `on.left` | `string` | Yes | — | Left side of join condition |
| `on.right` | `string` | Yes | — | Right side of join condition |
| `on.operator` | `'=' \| '!=' \| '<' \| '<=' \| '>' \| '>='` | No | `'='` | Join operator |
| `alias` | `string` | No | — | Alias for the joined table |

## Dot-Notation Field References

When using joins, prefix field names with the table name (or alias) to avoid ambiguity:

```typescript
honey.get({
  resource: 'posts',
  fields: [
    'posts.id',           // posts.id
    'posts.title',        // posts.title
    'author.name',        // users.name (via 'author' alias)
    'users.email'         // users.email (via table name)
  ],
  joins: [
    {
      table: 'users',
      type: 'left',
      on: { left: 'posts.author_id', right: 'users.id' },
      alias: 'author'     // Use 'author' prefix for this join's fields
    }
  ]
});
```

## Join with Filters

You can filter on joined table columns:

```typescript
honey.get({
  resource: 'posts',
  fields: ['posts.id', 'posts.title', 'users.name'],
  filter: {
    'users.role': { operator: '=', value: 'string' },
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

**Request:** `GET /api/posts?users.role=admin&posts.published=true`

## Multiple Joins

You can chain multiple joins for complex relationships:

```typescript
honey.get({
  resource: 'orders',
  fields: [
    'orders.id',
    'orders.total',
    'customers.name',
    'customers.email',
    'products.name',
    'products.price'
  ],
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
  ]
});
```

## Next Steps

- [Relationships Pattern](../patterns/relationships.md) — Real-world examples of working with related data
- [Filtering](filtering.md) — Learn about filter operators and presets
