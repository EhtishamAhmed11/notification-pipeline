import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "notification-pipeline",
  brokers: [process.env.KAFKA_BROKER],
});
const producer = kafka.producer();
let connected = false;

export async function connectProducer() {
  if (!connected) {
    await producer.connect();
    connected = true;
    console.log(`Producer connected`);
  }
}
export async function publishEvent(topic, event) {
  if (!connected) {
    await connectedProducer();
  }
  await producer.send({
    topic,
    messages: [{ value: JSON.stringify(event) }],
  });
  console.log(`Event published: ${event.eventType}`);
}
