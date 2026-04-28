### Functional Requirements 

# User
1. User can register with email and password
2. User can update its profile information
3. User Service will emit user.register and user.update event.

# Order
1. A Registered user can Create an order.
2. A User can Cancel its order after it has been created
3. An order transitions through states: created → paid → shipped → delivered.
4. Each order state will emit an event( order.created -> order.paid -> order.shipped -> order.delivered)

# Notification
1. All the events will be notified to user through websocket
2. All events from Kafka must be delivered to the relevant user's browser in real time

# AuditLog
1. Every event from every topic must be persisted to Postgres
2. No events should be lost, even if the service restarts


### Non Functional Requirements
- System must be able to scale to handle 100k users. 
- System must be able to handle 1000 concurrent users at peak 
- Event should be delivered must be under 750ms to corresponding service
- Notification Delivery Latency at most 1 second . 
### Reliability
- Events must not be lost if a consumer crashes (Kafka offset commits after processing)
- The order service must use the outbox pattern to guarantee event delivery to Kafka

### Observability
- Each service must expose a `/metrics` endpoint (Prometheus format)
- A Grafana dashboard must show: Kafka consumer lag, event throughput, WebSocket connections


### QPS
## Read QPS
100000/86400 = 1.157 or approax 2 QPS or 6 QPS (after multiplying with 3 for more realistic)

## Write QPS 
Concurrent Users = 1000
For Each User , Roughly 3 events are created i-e 3000 events for 1000 users 

3000/60 = 500 events/second (for peak load)