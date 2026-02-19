import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

const JWT_SECRET = "super_secret_key";

/**
 * Extend Express Request to include `user`
 */
interface AuthRequest extends Request {
  user?: string | JwtPayload;
}

/**
 * Role-based authorization middleware
 */
export const authorize = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): Response | void => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.sendStatus(401);
    }

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      // Ensure decoded is an object and has role
      if (
        typeof decoded === "object" &&
        "role" in decoded &&
        !roles.includes((decoded as any).role)
      ) {
        return res.sendStatus(403);
      }

      // Attach user to request
      req.user = decoded;

      next();
    } catch (err) {
      return res.sendStatus(401);
    }
  };
};
