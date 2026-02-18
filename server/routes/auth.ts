import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Db } from "mongodb";
import { connect } from "../services/mongodb";

const router = Router();
const JWT_SECRET = "superSecretKey";

/**
 * Interface for User document
 */
interface User {
  _id?: any;
  username: string;
  email: string;
  password: string;
  role: string;
}

// ========================
// Signup
// ========================
router.post("/signup", async (req: Request, res: Response): Promise<Response | void> => {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const db: Db = await connect();
    const users = db.collection<User>("users");

    const existing = await users.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await users.insertOne({
      username,
      email,
      password: hashedPassword,
      role: role || "user",
    });

    return res.json({ message: "User registered successfully" });

  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// ========================
// Login
// ========================
router.post("/login", async (req: Request, res: Response): Promise<Response | void> => {
  try {
    const { email, password } = req.body;

    const db: Db = await connect();
    const users = db.collection<User>("users");

    const user = await users.findOne({ email });

    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.json({ token, role: user.role });

  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
