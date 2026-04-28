# Service Boundaries

> Architecture: Modular monolith with event-driven layer.
> One Postgres database, shared instance. Each module owns its own tables and never queries another module's tables directly. Inter-service communication happens exclusively through Kafka events.

---

## User module

- **Tables it owns:** `users`
- **Events it produces:** `user.registered`, `user.updated`
- **Events it consumes:** none — user module does not react to any external events
- **Exposes:** REST API for registration and profile update

---

## Order module

- **Tables it owns:** `orders`, `order_items`, `outbox`
- **Events it produces:** `order.created`, `order.paid`, `order.shipped`, `order.delivered`, `order.cancelled`
- **Events it consumes:** none — order state transitions are triggered by API calls, not events
- **Exposes:** REST API for creating, updating, and cancelling orders
- **Note:** Uses the outbox pattern — events are written to the `outbox` table inside the same DB transaction as the order update, then a background worker publishes them to Kafka. This guarantees no event is lost if Kafka is temporarily down.

---

## Notification module

- **Tables it owns:** none — stateless, no persistent storage
- **Events it produces:** none
- **Events it consumes:** all events from user and order modules (`user.registered`, `user.updated`, `order.created`, `order.paid`, `order.shipped`, `order.delivered`, `order.cancelled`)
- **Internal state:** in-memory map of `userId → WebSocket connection`
- **Responsibility:** on receiving any event from Kafka, look up the relevant user's active WebSocket connection and push the notification. If the user is not connected, the notification is dropped (v1 behaviour).

---

## Audit log module

- **Tables it owns:** `audit_logs`
- **Events it produces:** none — pure consumer, read-only service
- **Events it consumes:** all events from all topics
- **Responsibility:** persist every event to the `audit_logs` table with full payload, timestamp, source service, topic, and event type. No events should be lost — Kafka offsets are committed only after successful database write.

---

## Cross-cutting rules

1. No module queries another module's tables directly — ever.
2. All inter-module communication goes through Kafka events.
3. The outbox pattern is used in the order module to guarantee at-least-once delivery to Kafka.
4. Each module has its own folder under `/src` and is responsible for its own DB migrations.
