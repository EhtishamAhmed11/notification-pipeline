# Real-Time Event-Driven Notification Pipeline

A production-grade backend system demonstrating event-driven architecture 
using Node.js, Kafka, PostgreSQL, and WebSockets.

## Architecture

- **User module** — registration and profile management, emits user events
- **Order module** — order lifecycle management with outbox pattern
- **Notification module** — real-time WebSocket delivery of events
- **Audit log module** — persistent record of every event in the system

## Tech Stack

- Node.js + Express
- Apache Kafka (event bus)
- PostgreSQL (persistence)
- WebSockets (real-time delivery)
- Docker + Docker Compose (infrastructure)
- Knex (query builder + migrations)

## Key Patterns

- **Outbox pattern** — guarantees no events are lost if Kafka is temporarily down
- **Event-driven architecture** — modules communicate exclusively through Kafka events
- **At-least-once delivery** — Kafka offset commits after successful processing
- **Idempotent consumers** — audit log deduplicates events using unique event IDs

## Getting Started

### Prerequisites
- Node.js 18+
- Docker + Docker Compose

### Setup

1. Clone the repo
```bash
   git clone <your-repo-url>
   cd notification-pipeline
```

2. Install dependencies
```bash
   npm install
```

3. Copy environment variables
```bash
   cp .env.example .env
```

4. Start infrastructure
```bash
   cd infra && docker-compose up -d
```

5. Run migrations
```bash
   npx knex --knexfile knexfile.mjs migrate:latest
```

6. Start the server
```bash
   node src/index.js
```

## API Endpoints

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/users/register | Register a new user |
| PATCH | /api/users/:userId | Update user profile |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/orders | Create a new order |
| PATCH | /api/orders/:orderId/status | Update order status |

## Event Catalogue

| Event | Topic | Producer | Consumers |
|-------|-------|----------|-----------|
| user.registered | user-events | User module | Notification, Audit |
| user.updated | user-events | User module | Notification, Audit |
| order.created | order-events | Order module | Notification, Audit |
| order.paid | order-events | Order module | Notification, Audit |
| order.shipped | order-events | Order module | Notification, Audit |
| order.delivered | order-events | Order module | Notification, Audit |
| order.cancelled | order-events | Order module | Notification, Audit |

## Project Structure

```
src/
  user/         — user module
  order/        — order module + outbox worker
  notification/ — WebSocket + Kafka consumer
  audit/        — audit log consumer
  kafka/        — shared Kafka producer
infra/
  docker-compose.yml
migrations/
docs/
  requirements.md
  service-boundaries.md
  event-catalogue.md
  data-model.md
```