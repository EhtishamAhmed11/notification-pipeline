import { Kafka } from "kafkajs";
import db from "../../db.js";
import { kafkaEventsPublished, outboxQueueDepth } from "../metrics.js";

const kafka = new Kafka({
  clientId: "outbox-worker",
  brokers: [process.env.KAFKA_BROKER],
});
const producer = kafka.producer();
let connected = false;

async function connectProducer() {
  if (!connected) {
    await producer.connect();
    connected = true;
    console.log(`outbox worker producer connected`);
  }
}
async function processOutbox() {
  const totalPending = await db("outbox")
    .where({ published: false })
    .count("id as count")
    .first();
  outboxQueueDepth.set(Number(totalPending.count));

  const pendingEvents = await db("outbox")
    .where({ published: false })
    .orderBy("created_at", "asc")
    .limit(10);

  if (pendingEvents.length === 0) return;

  console.log(
    `Outbox worker: found ${pendingEvents.length} unpublished events`,
  );

  for (const row of pendingEvents) {
    try {
      await producer.send({
        topic: row.topic,
        messages: [{ value: JSON.stringify(row.payload) }],
      });
      await db("outbox").where({ id: row.id }).update({ published: true });
      console.log(
        `Outbox worker: published and marked done - ${row.event_type}`,
      );
      kafkaEventsPublished.inc({
        topic: row.topic,
        event_type: row.event_type,
      });
    } catch (error) {
      console.error(
        `Outbox worker: failed to publish ${row.event_type} — ${error.message}`,
      );
    }
  }
}
export async function startOutboxWorker() {
  await connectProducer();
  console.log(`Outbox worker started - polling after every 5 second`);
  setInterval(processOutbox, 5000);
}
