# Data Model

> Single Postgres database, shared instance.
> Each module owns its tables exclusively — no module queries another module's tables directly.
> All inter-module communication happens through Kafka events.

---

## User module

### `users`

| Column       | Type        | Constraints         | Description                  |
|--------------|-------------|---------------------|------------------------------|
| user_id      | UUID        | PK                  | Unique identifier            |
| name         | VARCHAR     | NOT NULL            | Full name                    |
| email        | VARCHAR     | NOT NULL, UNIQUE    | Login email                  |
| password     | VARCHAR     | NOT NULL            | Hashed password — never plain text |
| created_at   | TIMESTAMP   | NOT NULL, DEFAULT NOW() | Registration time        |
| updated_at   | TIMESTAMP   | NOT NULL, DEFAULT NOW() | Last profile update      |

---

## Order module

### `orders`

| Column       | Type        | Constraints         | Description                        |
|--------------|-------------|---------------------|------------------------------------|
| order_id     | UUID        | PK                  | Unique identifier                  |
| user_id      | UUID        | FK → users.user_id  | Who placed the order               |
| status       | VARCHAR     | NOT NULL            | created, paid, shipped, delivered, cancelled |
| total_amount | NUMERIC     | NOT NULL            | Sum of all item line totals        |
| currency     | VARCHAR     | NOT NULL, DEFAULT 'PKR' | Currency code                 |
| created_at   | TIMESTAMP   | NOT NULL, DEFAULT NOW() | When order was placed         |
| updated_at   | TIMESTAMP   | NOT NULL, DEFAULT NOW() | Last status change            |

### `order_items`

| Column       | Type        | Constraints              | Description                    |
|--------------|-------------|--------------------------|--------------------------------|
| item_id      | UUID        | PK                       | Unique identifier              |
| order_id     | UUID        | FK → orders.order_id     | Which order this item belongs to |
| item_name    | VARCHAR     | NOT NULL                 | Name of the product            |
| description  | TEXT        |                          | Optional product description   |
| quantity     | INTEGER     | NOT NULL                 | Number of units                |
| unit_price   | NUMERIC     | NOT NULL                 | Price per single unit          |
| currency     | VARCHAR     | NOT NULL, DEFAULT 'PKR'  | Currency code                  |

### `outbox`

> Used by the outbox pattern — events are written here inside the same DB transaction
> as the order update, then a background worker publishes them to Kafka.
> This guarantees no event is lost if Kafka is temporarily down.

| Column       | Type        | Constraints             | Description                         |
|--------------|-------------|-------------------------|-------------------------------------|
| id           | UUID        | PK                      | Unique identifier                   |
| event_type   | VARCHAR     | NOT NULL                | e.g. `order.created`                |
| topic        | VARCHAR     | NOT NULL                | Kafka topic e.g. `order-events`     |
| payload      | JSONB       | NOT NULL                | Full event JSON including envelope  |
| published    | BOOLEAN     | NOT NULL, DEFAULT FALSE | False until worker publishes to Kafka |
| created_at   | TIMESTAMP   | NOT NULL, DEFAULT NOW() | When the event was written          |

---

## Audit log module

### `audit_logs`

> Append-only table — rows are never updated or deleted.
> Every event from every Kafka topic is persisted here permanently.

| Column       | Type        | Constraints             | Description                              |
|--------------|-------------|-------------------------|------------------------------------------|
| id           | UUID        | PK                      | Unique identifier                        |
| event_id     | UUID        | NOT NULL, UNIQUE        | From event envelope — prevents duplicate writes |
| event_type   | VARCHAR     | NOT NULL                | e.g. `order.created`                     |
| topic        | VARCHAR     | NOT NULL                | Kafka topic the event came from          |
| source       | VARCHAR     | NOT NULL                | Module that emitted the event            |
| payload      | JSONB       | NOT NULL                | Full event payload                       |
| created_at   | TIMESTAMP   | NOT NULL, DEFAULT NOW() | When the event was received              |