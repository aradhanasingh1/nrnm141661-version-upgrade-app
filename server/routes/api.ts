import { Router, Request, Response } from "express";
import { authorize } from "../middleware/auth";

const router = Router();

// Extend Express Request to include `user`
interface AuthRequest extends Request {
  user?: any;
}

router.get(
  "/profile",
  authorize(["user", "admin"]), // 👈 pass roles here
  (req: AuthRequest, res: Response) => {
    res.json({ user: req.user });
  }
);

export default router;
