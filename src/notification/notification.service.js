import { WebSocketServer } from "ws";
import { Kafka } from "kafkajs";
import { wsConnectionCount } from "../metrics.js";

const connections = new Map(); // userId → ws

export function sendNotification(userId, event) {
  const ws = connections.get(userId);
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(event));
    console.log(`Notification sent to user: ${userId} — ${event.eventType}`);
  } else {
    console.log(`User ${userId} not connected — notification dropped`);
  }
}

export function startNotificationService(server) {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws) => {
    console.log("New WebSocket connection established");

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.userId) {
          connections.set(message.userId, ws);
          console.log(`User registered: ${message.userId}`);
          wsConnectionCount.inc();
          ws.send(
            JSON.stringify({
              type: "connected",
              message: "You are now registered for notifications",
            }),
          );
        }
      } catch (error) {
        console.error("Invalid message format:", error.message);
      }
    });

    ws.on("close", () => {
      for (const [userId, socket] of connections.entries()) {
        if (socket === ws) {
          connections.delete(userId);
          console.log(`User disconnected: ${userId}`);
          wsConnectionCount.dec(); 
          break;
        }
      }
    });
  });

  console.log("WebSocket server started");
  startNotificationConsumer();
}

async function startNotificationConsumer() {
  const kafka = new Kafka({
    clientId: "notification-consumer",
    brokers: [process.env.KAFKA_BROKER],
  });

  const consumer = kafka.consumer({ groupId: "notification-group" });
  await consumer.connect();

  await consumer.subscribe({ topic: "user-events", fromBeginning: false });
  await consumer.subscribe({ topic: "order-events", fromBeginning: false });

  console.log("Notification consumer started");

  await consumer.run({
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value.toString());
      const userId = event.payload?.userId;

      if (!userId) return;

      sendNotification(userId, {
        eventType: event.eventType,
        message: buildMessage(event),
        timestamp: event.timestamp,
      });
    },
  });
}

function buildMessage(event) {
  switch (event.eventType) {
    case "order.created":
      return "Your order has been placed successfully";
    case "order.paid":
      return "Your payment has been confirmed";
    case "order.shipped":
      return "Your order is on its way";
    case "order.delivered":
      return "Your order has been delivered";
    case "order.cancelled":
      return "Your order has been cancelled";
    case "user.registered":
      return "Welcome! Your account has been created";
    case "user.updated":
      return "Your profile has been updated";
    default:
      return "You have a new notification";
  }
}
