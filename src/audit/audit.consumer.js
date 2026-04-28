import { Kafka } from "kafkajs";
import db from "../../db.js";

const kafka = new Kafka({
  clientId: "audit-consumer",
  brokers: [process.env.KAFKA_BROKER],
});

const consumer = kafka.consumer({ groupId: "audit-group" });

export async function startAuditConsumer() {
  await consumer.connect();

  await consumer.subscribe({ topic: "user-events", fromBeginning: true });
  await consumer.subscribe({ topic: "order-events", fromBeginning: true });
  console.log("Audit consumer started");

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const event = JSON.parse(message.value.toString());
      try {
        await db("audit_logs").insert({
          event_id: event.eventId,
          event_type: event.eventType,
          topic: topic,
          source: event.source,
          payload: JSON.stringify(event.payload),
        });
        console.log(`Audit log saved: ${event.eventType}`);
      } catch (error) {
        if (error.code === "23505") {
          console.log(`Duplicate event skipped: ${event.eventId}`);
        } else {
          throw error;
        }
      }
    },
  });
}
