import {
  Registry,
  Gauge,
  Counter,
  Histogram,
  collectDefaultMetrics,
} from "prom-client";

const register = new Registry();

collectDefaultMetrics({ register });

export const httpRequestCounter = new Counter({
  name: "http_request_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status"],
  registers: [register],
});

export const httpRequestDuration = new Histogram({
  name: "http_request_duration_ms",
  help: "HTTP request duration in milliseconds",
  labelNames: ["method", "route"],
  buckets: [10, 50, 100, 200, 500, 1000],
  registers: [register],
});

export const outboxQueueDepth = new Gauge({
  name: "outbox_queue_depth",
  help: "Number of unpublished events in the outbox",
  registers: [register],
});

export const wsConnectionCount = new Gauge({
  name: "websocket_connections_active",
  help: "Number of active WebSocket connections",
  registers: [register],
});

export const kafkaEventsPublished = new Counter({
  name: "kafka_events_published_total",
  help: "Total number of events published to kafka",
  labelNames: ["topic", "event_type"],
  registers: [register],
});

export const kafkaEventsConsumed = new Counter({
  name: "kafka_events_consumed_total",
  help: "Total number of events consumed from Kafka",
  labelNames: ["topic", "event_type", "consumer_group"],
  registers: [register],
});

export { register };
