import express from "express";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import db from "../../db.js";
import { publishEvent } from "../kafka/producer.js";
const router = express.Router();
import jwt from "jsonwebtoken";
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Name, email and password are required" });
    }
    const existing = await db("users").where({ email }).first();
    if (existing) {
      return res.status(400).json({ error: "Email already registered" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const [user] = await db("users")
      .insert({
        name,
        email,
        password: hashedPassword,
      })
      .returning(["user_id", "name", "email", "created_at"]);
    console.log(`User registered to database`);
    const event = {
      eventId: uuidv4(),
      eventType: "user.registered",
      version: "1.0",
      timestamp: new Date().toISOString(),
      source: "user-service",
      payload: {
        userId: user.user_id,
        name: user.name,
        email: user.email,
        created_at: user.created_at,
      },
    };
    await publishEvent("user-events", event);

    return res.status(201).json({
      message: "user registered successfully",
      user: {
        userId: user.user_id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log(`Error in register user:${error.message}`);
    return res.status(500).json({ error: "Internal server error" });
  }
});
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }
    const user = await db("users").where({ email }).first();
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }
    const token = jwt.sign(
      { userId: user.user_id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    return res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    console.log(`Error in login user: ${error.message}`);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});
router.patch("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const user = await db("users").where({ user_id: userId }).first();
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const { name, email } = req.body;
    if (!name && !email) {
      return res
        .status(400)
        .json({ error: "At least one field (name or email) is required" });
    }

    const updatedFields = {};
    if (name) updatedFields.name = name;
    if (email) updatedFields.email = email;
    updatedFields.updated_at = new Date();

    await db("users").where({ user_id: userId }).update(updatedFields);

    const event = {
      eventId: uuidv4(),
      eventType: "user.updated",
      version: "1.0",
      timestamp: new Date().toISOString(),
      source: "user-service",
      payload: {
        userId: userId,
        updatedField: Object.keys(updatedFields)[0],
        newValue: Object.values(updatedFields)[0],
        updatedAt: updatedFields.updated_at,
      },
    };

    await publishEvent("user-events", event);

    return res
      .status(200)
      .json({ message: "User updated successfully", updatedFields });
  } catch (error) {
    console.log(`Error in update user: ${error.message}`);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});
export default router;
