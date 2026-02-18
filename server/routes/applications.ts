import * as express from "express";
import { Request, Response } from "express";
import { connect } from "../services/mongodb";
import { v4 as uuidv4 } from "uuid";
import {
  completeKycSchema,
  completeUnderwritingSchema,
  createApplicationSchema,
  rejectDecisionSchema,
  startUnderwritingSchema,
  submitKycSchema,
} from "../validations/appliction.schemas";
import { submitInfoSchema } from "../validations/appliction.schemas";
import { createAuditEntry } from "../utils/audit";

import { ZodError } from "zod";

const router = express.Router();

/* ======================================================
   RESPONSE HELPERS (DAY 8 GUARDRAILS)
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

const ensureStage = (
  res: Response,
  currentStage: string,
  expectedStage: string,
) => {
  if (currentStage !== expectedStage) {
    return errorResponse(
      res,
      400,
      "STAGE_MISMATCH",
      `Expected stage ${expectedStage} but current stage is ${currentStage}`,
    );
  }
  return null;
};

/* ======================================================
   CREATE APPLICATION
====================================================== */
/**
 * @swagger
 * /api/application/create:
 *   post:
 *     summary: Create new application
 *     tags: [Application]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               applicantName:
 *                 type: string
 *               applicantEmail:
 *                 type: string
 *               applicantPhone:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *               applicationType:
 *                 type: string
 *               purpose:
 *                 type: string
 *     responses:
 *       201:
 *         description: Application created successfully
 */

router.post("/create", async (req: Request, res: Response) => {
  try {
    const data = createApplicationSchema.parse(req.body);
    const db = await connect();

    const applicationNumber = `APP-${uuidv4()}`;
    const actor = data.applicantEmail; // in real app, get from auth context
    // const actor = req.user?.email || "SYSTEM"; // if auth exists

    const application = {
      applicationNumber,
      ...data,
      purposeDescription: data.purposeDescription || "",
      currentStatus: "SUBMITTED",
      currentStage: "INFO",
      info: null,
      auditTrail: [
        createAuditEntry("APPLICATION_CREATED", null, "INFO", actor),
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection("applications").insertOne(application);

    return successResponse(
      res,
      201,
      { applicationNumber },
      "Application created successfully",
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);
    }

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   GET ALL APPLICATIONS
====================================================== */
/**
 * @swagger
 * /api/application/applications:
 *   get:
 *     summary: Get all applications
 *     tags: [Application]
 *     responses:
 *       200:
 *         description: List of applications
 */

router.get("/applications", async (_req: Request, res: Response) => {
  try {
    const db = await connect();

    const applications = await db
      .collection("applications")
      .find({})
      .sort({ createdAt: -1 })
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
        purposeDescription: 1,
        currentStage: 1,
        currentStatus: 1,
      })
      .toArray();

    return successResponse(res, 200, applications);
  } catch {
    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   GET APPLICATION BY NUMBER
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}:
 *   get:
 *     summary: Get application by number
 *     tags: [Application]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Application details
 *       404:
 *         description: Application not found
 */

router.get("/:applicationNumber", async (req: Request, res: Response) => {
  try {
    const { applicationNumber } = req.params;
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application) {
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");
    }

    return successResponse(res, 200, application);
  } catch {
    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   INFO STAGE
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}/info:
 *   put:
 *     summary: Submit Info Stage
 *     tags: [Info]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Info submitted successfully
 *       400:
 *         description: Validation or stage mismatch
 */

router.put("/:applicationNumber/info", async (req: Request, res: Response) => {
  try {
    const validatedData = submitInfoSchema.parse(req.body);
    const { applicationNumber } = req.params;
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application) {
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");
    }

    const stageError = ensureStage(res, application.currentStage, "INFO");
    if (stageError) return stageError;

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "SYSTEM";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          info: {
            dob: new Date(validatedData.dob),
            panNumber: validatedData.panNumber,
            employmentType: validatedData.employmentType,
            monthlyIncome: validatedData.monthlyIncome,
          },
          currentStage: "KYC",
          currentStatus: "INFO_COMPLETED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: createAuditEntry(
            "INFO_SUBMITTED",
            oldStage,
            "KYC",
            actor,
          ),
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(res, 200, updated, "Info submitted successfully");
  } catch (err) {
    if (err instanceof ZodError) {
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);
    }

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   KYC SUBMIT
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}/kyc/submit:
 *   put:
 *     summary: Submit KYC
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: KYC submitted
 */

router.put("/:applicationNumber/kyc/submit", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const validatedData = submitKycSchema.parse(req.body);
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    const stageError = ensureStage(res, application.currentStage, "KYC");
    if (stageError) return stageError;

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "USER";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          kyc: {
            ...validatedData,
            status: "SUBMITTED",
            submittedAt: new Date(),
          },
          currentStatus: "KYC_SUBMITTED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: {
            action: "KYC_SUBMITTED",
            oldStage,
            newStage: oldStage, // still KYC
            actor,
            timestamp: new Date(),
          },
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(res, 200, updated, "KYC submitted successfully");
  } catch (err) {
    if (err instanceof ZodError)
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   KYC COMPLETE
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}/kyc/complete:
 *   put:
 *     summary: Complete KYC (Admin)
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: KYC completed
 */

router.put("/:applicationNumber/kyc/complete", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const validatedData = completeKycSchema.parse(req.body);
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    if (!application.kyc || application.kyc.status !== "SUBMITTED")
      return errorResponse(res, 400, "STAGE_MISMATCH", "KYC not submitted yet");

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "ADMIN";

    const isVerified = validatedData.result === "VERIFIED";
    const newStage = isVerified ? "UNDERWRITING" : "KYC";
    const action = isVerified ? "KYC_VERIFIED" : "KYC_REJECTED";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          "kyc.status": validatedData.result,
          "kyc.reviewedAt": new Date(),
          "kyc.reviewReason": validatedData.reason || null,
          currentStage: newStage,
          currentStatus: isVerified ? "KYC_VERIFIED" : "KYC_FAILED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: {
            action,
            oldStage,
            newStage,
            actor,
            timestamp: new Date(),
          },
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(res, 200, updated, `KYC ${validatedData.result}`);
  } catch (err) {
    if (err instanceof ZodError)
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   UNDERWRITING START
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}/underwriting/start:
 *   put:
 *     summary: Start Underwriting
 *     tags: [Underwriting]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Underwriting submitted
 */

router.put("/:applicationNumber/underwriting/start", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const validatedData = startUnderwritingSchema.parse(req.body);
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    const stageError = ensureStage(
      res,
      application.currentStage,
      "UNDERWRITING",
    );
    if (stageError) return stageError;

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "USER";

    const debtToIncomeRatio =
      validatedData.income > 0
        ? validatedData.expenses / validatedData.income
        : 0;

    let riskLevel = "LOW";

    if (validatedData.creditScore < 600 || debtToIncomeRatio > 0.6)
      riskLevel = "HIGH";
    else if (validatedData.creditScore < 700 || debtToIncomeRatio > 0.4)
      riskLevel = "MEDIUM";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          underwriting: {
            ...validatedData,
            debtToIncomeRatio,
            riskLevel,
            status: "SUBMITTED",
            startedAt: new Date(),
          },
          currentStatus: "UNDERWRITING_SUBMITTED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: {
            action: "UNDERWRITING_SUBMITTED",
            oldStage,
            newStage: oldStage, // still UNDERWRITING
            actor,
            timestamp: new Date(),
          },
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(
      res,
      200,
      updated,
      "Underwriting submitted successfully",
    );
  } catch (err) {
    if (err instanceof ZodError)
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   UNDERWRITING COMPLETE
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}/underwriting/complete:
 *   put:
 *     summary: Complete Underwriting (Admin)
 *     tags: [Underwriting]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Underwriting decision complete
 */

router.put("/:applicationNumber/underwriting/complete", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const validatedData = completeUnderwritingSchema.parse(req.body);
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    if (
      !application.underwriting ||
      application.underwriting.status !== "SUBMITTED"
    )
      return errorResponse(
        res,
        400,
        "STAGE_MISMATCH",
        "Underwriting not submitted yet",
      );

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "ADMIN";

    const riskLevel = application.underwriting.riskLevel;

    const finalDecision =
      validatedData.decision ||
      (riskLevel === "HIGH" ? "REJECTED" : "APPROVED");

    const newStage = finalDecision === "APPROVED" ? "DECISION" : "UNDERWRITING";

    const action =
      finalDecision === "APPROVED"
        ? "UNDERWRITING_APPROVED"
        : "UNDERWRITING_REJECTED";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          "underwriting.status": finalDecision,
          "underwriting.reviewReason": validatedData.reason || null,
          "underwriting.reviewedAt": new Date(),
          currentStage: newStage,
          currentStatus:
            finalDecision === "APPROVED"
              ? "UNDERWRITING_APPROVED"
              : "UNDERWRITING_REJECTED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: {
            action,
            oldStage,
            newStage,
            actor,
            timestamp: new Date(),
          },
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(res, 200, updated, `Underwriting ${finalDecision}`);
  } catch (err) {
    if (err instanceof ZodError)
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   DECISION
====================================================== */
/**
 * @swagger
 * /api/application/{applicationNumber}/decision/approve:
 *   post:
 *     summary: Approve Application
 *     tags: [Decision]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Application approved
 */

router.post("/:applicationNumber/decision/approve", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    const stageError = ensureStage(res, application.currentStage, "DECISION");
    if (stageError) return stageError;

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "ADMIN";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          decision: {
            result: "APPROVED",
            decidedAt: new Date(),
          },
          currentStage: "COMPLETED",
          currentStatus: "APPLICATION_APPROVED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: {
            action: "APPLICATION_APPROVED",
            oldStage,
            newStage: "COMPLETED",
            actor,
            timestamp: new Date(),
          },
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(
      res,
      200,
      updated,
      "Application Approved Successfully",
    );
  } catch {
    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/application/{applicationNumber}/decision/reject:
 *   post:
 *     summary: Reject Application
 *     tags: [Decision]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Application rejected
 */

router.post("/:applicationNumber/decision/reject", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const validatedData = rejectDecisionSchema.parse(req.body);
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne({ applicationNumber });

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    const stageError = ensureStage(res, application.currentStage, "DECISION");
    if (stageError) return stageError;

    const oldStage = application.currentStage;
    const actor = application.applicantEmail || "ADMIN";

    await db.collection("applications").updateOne(
      { applicationNumber },
      {
        $set: {
          decision: {
            result: "REJECTED",
            reason: validatedData.reason,
            decidedAt: new Date(),
          },
          currentStage: "COMPLETED",
          currentStatus: "APPLICATION_REJECTED",
          updatedAt: new Date(),
        },
        $push: {
          auditTrail: {
            action: "APPLICATION_REJECTED",
            oldStage,
            newStage: "COMPLETED",
            actor,
            timestamp: new Date(),
          },
        },
      },
    );

    const updated = await db
      .collection("applications")
      .findOne({ applicationNumber });

    return successResponse(res, 200, updated, "Application Rejected");
  } catch (err) {
    if (err instanceof ZodError)
      return errorResponse(res, 400, "VALIDATION_ERROR", err.errors[0].message);

    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

/* ======================================================
   Audit Trail api Endpoint 
====================================================== */

/**
 * @swagger
 * /api/application/{applicationNumber}/audit:
 *   get:
 *     summary: Get audit trail
 *     tags: [Audit]
 *     parameters:
 *       - in: path
 *         name: applicationNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Audit trail list
 */

router.get("/:applicationNumber/audit", async (req, res) => {
  try {
    const { applicationNumber } = req.params;
    const db = await connect();

    const application = await db
      .collection("applications")
      .findOne(
        { applicationNumber },
        { projection: { auditTrail: 1, _id: 0 } },
      );

    if (!application)
      return errorResponse(res, 404, "NOT_FOUND", "Application not found");

    const auditTrail = application.auditTrail || [];

    // Optional: Sort newest first
    auditTrail.sort(
      (a: any, b: any) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    return successResponse(res, 200, auditTrail, "Audit fetched successfully");
  } catch {
    return errorResponse(res, 500, "SERVER_ERROR", "Server error");
  }
});

export default router;
