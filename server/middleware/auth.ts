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

export default function auth(req: any, res: Response, next: NextFunction) {
  const token = req.cookies?.token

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
