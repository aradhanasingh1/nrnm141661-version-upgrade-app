import * as express from "express";
import { Request, Response } from "express";
import { connect } from "../services/mongodb";

const router = express.Router();

/* ======================================================
   RESPONSE HELPERS (MATCHING applications.ts)
====================================================== */

const errorResponse = (
  res: Response,
  status: number,
  code: string,
  message: string,
) => {
  return res.status(status).json({
    success: false,
    error: { code, message },
  });
};

const successResponse = (
  res: Response,
  status: number,
  data: any,
  message?: string,
) => {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
};

/* ======================================================
   GET ALL USERS (role = user)
====================================================== */

router.get("/users", async (_req: Request, res: Response) => {
  try {
    const db = await connect();

    const users = await db
      .collection("user")
      .find({ role: "user" })
      .project({
        _id: 0,
        email: 1,
        role: 1,
        createdAt: 1,
      })
      .sort({ createdAt: -1 })
      .toArray();

    return successResponse(res, 200, users);
  } catch (err) {
    console.error("Fetch users error:", err);
    return errorResponse(res, 500, "SERVER_ERROR", "Failed to fetch users");
  }
});

/* ======================================================
   KYC APPLICATIONS (Admin Dashboard)
====================================================== */

router.get("/kyc-applications", async (_req: Request, res: Response) => {
  try {
    const db = await connect();

    const applications = await db
      .collection("applications")
      .find({
        currentStage: "KYC",
        "kyc.status": "SUBMITTED",
      })
      .sort({ updatedAt: -1 })
      .project({
        _id: 0,
        applicationNumber: 1,
        applicantName: 1,
        applicantEmail: 1,
        applicantPhone: 1,
        amount: 1,
        currency: 1,
        applicationType: 1,
        purpose: 1,
        currentStatus: 1,
        currentStage: 1,
        info: 1,
        kyc: 1,
        createdAt: 1,
        updatedAt: 1,
      })
      .toArray();

    return successResponse(res, 200, applications);
  } catch (err) {
    console.error("Admin fetch KYC applications error:", err);
    return errorResponse(
      res,
      500,
      "SERVER_ERROR",
      "Failed to fetch KYC applications",
    );
  }
});

/* ======================================================
   UNDERWRITING APPLICATIONS
====================================================== */

router.get(
  "/underwriting-applications",
  async (_req: Request, res: Response) => {
    try {
      const db = await connect();

      const applications = await db
        .collection("applications")
        .find({
          currentStage: "UNDERWRITING",
          "underwriting.status": "SUBMITTED",
        })
        .sort({ updatedAt: -1 })
        .project({
          _id: 0,
          applicationNumber: 1,
          applicantName: 1,
          applicantEmail: 1,
          applicantPhone: 1,
          amount: 1,
          currency: 1,
          applicationType: 1,
          purpose: 1,
          currentStatus: 1,
          currentStage: 1,
          info: 1,
          kyc: 1,
          underwriting: 1,
          createdAt: 1,
          updatedAt: 1,
        })
        .toArray();

      return successResponse(res, 200, applications);
    } catch (err) {
      console.error("Admin fetch Underwriting applications error:", err);
      return errorResponse(
        res,
        500,
        "SERVER_ERROR",
        "Failed to fetch underwriting applications",
      );
    }
  },
);

/* ======================================================
   DECISION APPLICATIONS
====================================================== */

router.get("/decision-applications", async (_req: Request, res: Response) => {
  try {
    const db = await connect();

    const applications = await db
      .collection("applications")
      .find({
        currentStage: "DECISION",
        "underwriting.status": "APPROVED",
      })
      .sort({ updatedAt: -1 })
      .project({
        _id: 0,
        applicationNumber: 1,
        applicantName: 1,
        applicantEmail: 1,
        applicantPhone: 1,
        amount: 1,
        currency: 1,
        applicationType: 1,
        purpose: 1,
        currentStatus: 1,
        currentStage: 1,
        info: 1,
        kyc: 1,
        underwriting: 1,
        createdAt: 1,
        updatedAt: 1,
      })
      .toArray();

    return successResponse(res, 200, applications);
  } catch (err) {
    console.error("Admin fetch Decision applications error:", err);
    return errorResponse(
      res,
      500,
      "SERVER_ERROR",
      "Failed to fetch decision applications",
    );
  }
});

export default router;
