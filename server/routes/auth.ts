import * as express from "express"
import { Request, Response } from "express"
import bcrypt from "bcryptjs"
import { connect } from "../services/mongodb"
import { sign } from "../services/jwt"

const router = express.Router()

type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "STAGE_MISMATCH"
  | "BAD_REQUEST"
  | "SERVER_ERROR"

const apiError = (
  res: Response,
  status: number,
  errorCode: ApiErrorCode,
  message: string,
  extra?: any
) => {
  return res.status(status).json({
    success: false,
    errorCode,
    message,
    ...(extra ? extra : {})
  })
}

router.post("/register", async (req: Request, res: Response) => {
  const { email, password, role } = req.body

  if (!email || !password || !role) {
    return apiError(res, 400, "BAD_REQUEST", "Missing fields")
  }

  if (!["USER", "UNDERWRITER", "ADMIN"].includes(role)) {
    return apiError(res, 400, "BAD_REQUEST", "Invalid role")
  }

  try {
    const db = await connect()

    const existing = await db.collection("users").findOne({ email })
    if (existing) {
      return apiError(res, 400, "BAD_REQUEST", "User already exists")
    }

    const hashed = bcrypt.hashSync(password, 10)

    await db.collection("users").insertOne({
      email,
      password: hashed,
      role
    })

    return res.json({ success: true })
  } catch (err) {
    console.error(err)
    return apiError(res, 500, "SERVER_ERROR", "Server error")
  }
})

router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body

  if (!email || !password) {
    return apiError(res, 400, "BAD_REQUEST", "Missing credentials")
  }

  try {
    const db = await connect()
    const user = await db.collection("users").findOne({ email })

    if (!user) {
      return apiError(res, 401, "UNAUTHORIZED", "User not found")
    }

    const isMatch = bcrypt.compareSync(password, user.password)

    if (!isMatch) {
      return apiError(res, 401, "UNAUTHORIZED", "Invalid password")
    }

    const token = sign({
      id: String(user._id),
      email: user.email,
      role: user.role
    })

    res.cookie("token", token, {
      httpOnly: true
      // (optional)
      // sameSite: "lax",
      // secure: process.env.NODE_ENV === "production"
    })

    return res.json({
      success: true,
      role: user.role
    })
  } catch (err) {
    console.error(err)
    return apiError(res, 500, "SERVER_ERROR", "Server error")
  }
})

router.post("/logout", (req: Request, res: Response) => {
  res.clearCookie("token")
  return res.json({ success: true })
})

export default router
