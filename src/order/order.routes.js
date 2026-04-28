import express from "express";
import knex from "knex";
import db from "../../db.js";
import { v4 as uuidv4 } from "uuid";
const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { user_id, item_name, description, quantity, unit_price, currency } =
      req.body;

    if (!user_id || !item_name || !quantity || !unit_price || !currency) {
      return res.status(400).json({
        error:
          "user_id, item_name, quantity, unit_price and currency are required",
      });
    }

    const orderId = uuidv4();
    const itemId = uuidv4();
    const total_amount = quantity * unit_price;

    await db.transaction(async (trx) => {
      await trx("orders").insert({
        order_id: orderId,
        user_id: user_id,
        status: "created",
        total_amount: total_amount,
        currency: currency,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      await trx("order_items").insert({
        item_id: itemId,
        order_id: orderId,
        item_name: item_name,
        description: description,
        quantity: quantity,
        unit_price: unit_price,
        currency: currency,
      });

      const event = {
        eventId: uuidv4(),
        eventType: "order.created",
        version: "1.0",
        timestamp: new Date().toISOString(),
        source: "order-service",
        payload: {
          orderId: orderId,
          userId: user_id,
          items: [{ itemId, item_name, quantity, unit_price, currency }],
          totalAmount: total_amount,
          currency: currency,
          createdAt: new Date().toISOString(),
        },
      };

      await trx("outbox").insert({
        event_type: "order.created",
        topic: "order-events",
        payload: JSON.stringify(event),
        published: false,
      });
    });

    console.log(`Order created successfully`);
    return res
      .status(201)
      .json({ message: "Order created successfully", orderId });
  } catch (error) {
    console.error("Error creating order:", error.message);
    return res
      .status(500)
      .json({ error: "An error occurred while creating the order" });
  }
});

router.patch("/:orderId", async (req, res) => {
  try {
    const existingStatus = [
      "created",
      "paid",
      "shipped",
      "delivered",
      "cancelled",
    ];
    const { orderId } = req.params;
    const { status } = req.body;
    if (!orderId || !status) {
      return res
        .status(400)
        .json({ error: "order_id and status are required" });
    }
    if (!existingStatus.includes(status)) {
      return res.status(400).json({ error: "Invalid Status" });
    }
    const order = await db("orders").where({ order_id: orderId }).first();
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    let newStatus = "";
    switch (order.status) {
      case "created":
        newStatus = status === "cancelled" ? "cancelled" : "paid";
        break;
      case "paid":
        newStatus = "shipped";
        break;
      case "shipped":
        newStatus = "delivered";
        break;
      default:
        return res
          .status(400)
          .json({ error: `Cannot transition from ${order.status}` });
    }
    const event = {
      eventId: uuidv4(),
      eventType: `order.${newStatus}`,
      version: "1.0",
      timestamp: new Date().toISOString(),
      source: "order-service",
      payload: {
        orderId: orderId,
        userId: order.user_id,
        totalAmount: order.total_amount,
        currency: order.currency,
        updatedAt: new Date().toISOString(),
      },
    };
    await db.transaction(async (trx) => {
      await trx("orders")
        .where({ order_id: orderId })
        .update({ status: newStatus, updated_at: new Date().toISOString() });
      await trx("outbox").insert({
        event_type: `order.${newStatus}`,
        topic: "order-events",
        payload: JSON.stringify(event),
        published: false,
      });
    });
    console.log(`Order status updated successfully`);
    return res
      .status(200)
      .json({ message: "Order status updated successfully" });
  } catch (error) {
    console.error("Error updating order status:", error.message);
    return res
      .status(500)
      .json({ error: "An error occurred while updating the order status" });
  }
});
export default router;
