import "dotenv/config";
import express from "express";
import http from "http";
import userRoutes from "./user/user.routes.js";
import orderRoutes from "./order/order.routes.js";
import { connectProducer } from "./kafka/producer.js";
import { startAuditConsumer } from "./audit/audit.consumer.js";
import { startOutboxWorker } from "./order/outbox.worker.js";
import { startNotificationService } from "./notification/notification.service.js";
import {
  httpRequestCounter,
  httpRequestDuration,
  register,
} from "./metrics.js";
const app = express();

app.use(express.json());
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    httpRequestCounter.inc({
      method: req.method,
      route: req.path,
      status: res.statusCode,
    });
    httpRequestDuration.observe(
      { method: req.method, route: req.path },
      duration,
    );
  });
  next();
});
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});
const server = http.createServer(app);
async function start() {
  await connectProducer();
  await startAuditConsumer();
  await startOutboxWorker();
  startNotificationService(server);
  server.listen(3000, () => {
    console.log("Server running on port 3000");
  });
}

start().catch(console.error);
