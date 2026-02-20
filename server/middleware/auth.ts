import { Response, NextFunction } from "express"
import { verify } from "../services/jwt"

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

const getToken = (req: any) => {
  // 1) cookie token
  const cookieToken = req.cookies?.token
  if (cookieToken) return cookieToken

  // 2) Authorization: Bearer <token>
  const authHeader = req.headers?.authorization || ""
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.replace("Bearer ", "").trim()
  }

  return null
}

export default function auth(req: any, res: Response, next: NextFunction) {
  const token = getToken(req)

  if (!token) {
    return apiError(res, 401, "UNAUTHORIZED", "Unauthorized")
  }

  try {
    req.user = verify(token)
    next()
  } catch (err) {
    return apiError(res, 401, "UNAUTHORIZED", "Invalid token")
  }
}
