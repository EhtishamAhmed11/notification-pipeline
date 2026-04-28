# Event Catalogue

> This document defines the contract for every event in the system.
> All consumers and producers must conform to these schemas.
> Any change to a payload must be versioned and updated here first.

---

## Event Envelope

Every event shares these base fields regardless of type.
Event-specific data is always nested inside the `payload` field.

| Field       | Type    | Description                                        |
|-------------|---------|----------------------------------------------------|
| eventId     | UUID    | Unique ID for this event — used for idempotency    |
| eventType   | string  | Full event name e.g. `order.created`               |
| version     | string  | Schema version — always `"1.0"` for now            |
| timestamp   | ISO8601 | When the event was emitted e.g. `2026-03-28T10:00:00Z` |
| source      | string  | Module that emitted the event e.g. `order-service` |
| payload     | object  | Event-specific fields — defined per event below    |

### Example envelope

```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "eventType": "order.created",
  "version": "1.0",
  "timestamp": "2026-03-28T10:00:00Z",
  "source": "order-service",
  "payload": { }
}
```

---

## Order Events

All order events are published to the `order-events` Kafka topic.

---

### order.created

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `order-events`                         |
| Producer    | Order module                           |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "order.created",
  "version": "1.0",
  "timestamp": "2026-03-28T10:00:00Z",
  "source": "order-service",
  "payload": {
    "orderId": "ord_abc123",
    "userId": "usr_xyz789",
    "status": "created",
    "items": [
      {
        "itemId": "item_001",
        "name": "Laptop Stand",
        "quantity": 2,
        "price": 2250
      }
    ],
    "totalAmount": 4500,
    "currency": "PKR",
    "createdAt": "2026-03-28T10:00:00Z"
  }
}
```

---

### order.paid

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `order-events`                         |
| Producer    | Order module                           |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "order.paid",
  "version": "1.0",
  "timestamp": "2026-03-28T10:05:00Z",
  "source": "order-service",
  "payload": {
    "orderId": "ord_abc123",
    "userId": "usr_xyz789",
    "paymentId": "pay_001",
    "amount": 4500,
    "currency": "PKR",
    "paymentMethod": "credit_card",
    "status": "paid",
    "paidAt": "2026-03-28T10:05:00Z"
  }
}
```

---

### order.shipped

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `order-events`                         |
| Producer    | Order module                           |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "order.shipped",
  "version": "1.0",
  "timestamp": "2026-03-29T08:00:00Z",
  "source": "order-service",
  "payload": {
    "orderId": "ord_abc123",
    "userId": "usr_xyz789",
    "shipmentId": "shp_001",
    "destination": "House 12, Street 4, Islamabad",
    "estimatedDelivery": "2026-03-31",
    "shippedAt": "2026-03-29T08:00:00Z"
  }
}
```

---

### order.delivered

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `order-events`                         |
| Producer    | Order module                           |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "order.delivered",
  "version": "1.0",
  "timestamp": "2026-03-31T14:00:00Z",
  "source": "order-service",
  "payload": {
    "orderId": "ord_abc123",
    "userId": "usr_xyz789",
    "deliveredAt": "2026-03-31T14:00:00Z"
  }
}
```

---

### order.cancelled

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `order-events`                         |
| Producer    | Order module                           |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "order.cancelled",
  "version": "1.0",
  "timestamp": "2026-03-28T11:00:00Z",
  "source": "order-service",
  "payload": {
    "orderId": "ord_abc123",
    "userId": "usr_xyz789",
    "status": "cancelled",
    "reason": "Customer requested cancellation",
    "cancelledAt": "2026-03-28T11:00:00Z"
  }
}
```

---

## User Events

All user events are published to the `user-events` Kafka topic.

---

### user.registered

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `user-events`                          |
| Producer    | User module                            |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "user.registered",
  "version": "1.0",
  "timestamp": "2026-03-28T09:00:00Z",
  "source": "user-service",
  "payload": {
    "userId": "usr_xyz789",
    "username": "ehtisham",
    "email": "ehtisham@example.com",
    "createdAt": "2026-03-28T09:00:00Z"
  }
}
```

---

### user.updated

| Field       | Value                                  |
|-------------|----------------------------------------|
| Kafka topic | `user-events`                          |
| Producer    | User module                            |
| Consumers   | Notification module, Audit log module  |

```json
{
  "eventId": "uuid",
  "eventType": "user.updated",
  "version": "1.0",
  "timestamp": "2026-03-28T09:30:00Z",
  "source": "user-service",
  "payload": {
    "userId": "usr_xyz789",
    "updatedField": "email",
    "newValue": "newemail@example.com",
    "updatedAt": "2026-03-28T09:30:00Z"
  }
}
```