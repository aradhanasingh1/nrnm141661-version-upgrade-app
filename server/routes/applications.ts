import express, { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { connect } from "../services/mongodb";
import upload from "../middleware/multerConfig";

const router = express.Router();
/**
 * @swagger
 * /api/applications:
 *   get:
 *     summary: Get all applications
 *     tags: [Applications]
 *     responses:
 *       200:
 *         description: Applications fetched successfully
 */

/**
 * ===================================================
 * 📝 Save Audit Log
 * ===================================================
 */
async function saveAudit(
  db: any,
  appId: string,
  action: string,
  actor: string,
  fromStage: string,
  toStage: string,
  extra: any = {},
) {
  await db.collection("audit_logs").insertOne({
    appId: new ObjectId(appId),
    action,
    fromStage,
    toStage,
    actor,
    timestamp: new Date(),
    ...extra,
  });
}

/**
 * ===================================================
 * 🔄 AUTO-AUDIT DISPATCHER
 * ===================================================
 */
const AUDIT_MESSAGES: any = {
  Info: "Info Completed",

  // KYC
  "KYC-Pending": "KYC Submitted",
  KYC: "KYC In Progress",

  "KYC Approved": "KYC Approved",
  "KYC Rejected": "KYC Rejected",

  // Underwriting
  Underwriting: "Underwriting Completed",

  // Final decision
  Decision: "Final Decision Completed",
  Approved: "Final Decision Approved",
  Rejected: "Final Decision Rejected",
};

async function pushAudit(db: any, app: any, toStage: string, extra: any = {}) {
  const action = AUDIT_MESSAGES[toStage] || `Moved to ${toStage}`;
  await saveAudit(
    db,
    String(app._id),
    action,
    app.createdUsername,
    app.currentStage || "N/A",
    toStage,
    extra,
  );
}

/**
 * ===================================================
 * 🎯 Error Helper
 * ===================================================
 */
const sendError = (
  res: Response,
  status: number,
  code: string,
  message: string,
  extra: any = {},
) => {
  return res.status(status).json({
    success: false,
    error: { code, message, ...extra },
  });
};
function isValidObjectId(id: any) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

/**
 * ===================================================
 * GET Application(s)
 * ===================================================
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const collection = db.collection("applications");

    // ================================
    // GET BY ID
    // ================================
    if (req.query.id) {
      const appId = req.query.id as string;

      if (!isValidObjectId(appId)) {
        return res.status(400).json({
          success: false,
          error: { code: "INVALID_ID", message: "Invalid application ID" },
        });
      }

      const appData = await collection.findOne({
        _id: new ObjectId(appId),
      });

      if (!appData) {
        return res.status(404).json({
          success: false,
          error: { code: "NOT_FOUND", message: "Application not found" },
        });
      }

      // -----------------------------------------
      // Fetch created user details SAFELY
      // -----------------------------------------
      let user = null;

      if (appData.createdBy && isValidObjectId(appData.createdBy)) {
        user = await db
          .collection("users")
          .findOne({ _id: new ObjectId(appData.createdBy) });
      }

      // -----------------------------------------
      // Return final enriched object
      // -----------------------------------------
      return res.json({
        success: true,
        data: {
          ...appData,
          createdUsername: user?.username || null,
          createdUserRole: user?.role || null,
          createdUserEmail: user?.email || null,
        },
      });
    }

    // ================================
    // GET ALL APPLICATIONS
    // ================================
    const apps = await collection.find({}).toArray();
    return res.json({ success: true, data: apps });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({
      success: false,
      error: { code: "SERVER_ERROR", message: "Internal server error" },
    });
  }
});
/**
 * @swagger
 * /api/applications:
 *   post:
 *     summary: Create new application
 *     tags: [Applications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Application created
 */

/**
 * ===================================================
 * CREATE Application
 * ===================================================
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const db = await connect();

    const newApp = {
      ...req.body,
      currentStage: "Info",
      currentStatus: "In Progress",
      createdBy: req.body.createdBy,
      createdUsername: req.body.createdUsername,
      createdUserRole: req.body.createdUserRole,
      createdAt: new Date(),
    };

    const result = await db.collection("applications").insertOne(newApp);

    await saveAudit(
      db,
      result.insertedId.toString(),
      "Create Application",
      newApp.createdUsername,
      "N/A",
      "Info",
    );

    return res.json({
      success: true,
      insertedId: result.insertedId,
    });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/applications/{id}/info:
 *   put:
 *     summary: Move application from Info to KYC
 *     tags: [Applications]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Moved to KYC
 */

/**
 * ===================================================
 * INFO → KYC
 * ===================================================
 */
router.put("/:id/info", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const id = req.params.id;

    const app = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) });

    if (!app) return sendError(res, 404, "NOT_FOUND", "Application not found");

    if (app.currentStage !== "Info")
      return sendError(res, 400, "STAGE_MISMATCH", "Invalid stage transition");

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...req.body,
          currentStage: "KYC",
          currentStatus: "In Progress",
          updatedAt: new Date(),
        },
      },
    );

    await pushAudit(db, app, "KYC");

    return res.json({ success: true, message: "Moved to KYC" });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/applications/kyc/submit:
 *   put:
 *     summary: Submit KYC details
 *     tags: [Applications]
 *     parameters:
 *       - in: query
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: KYC submitted
 */

/**
 * ===================================================
 * KYC SUBMIT
 * ===================================================
 */
router.put("/kyc/submit", upload.single("document"), async (req, res) => {
  try {
    const db = await connect();
    const id = req.query.id as string;

    if (!id)
      return sendError(res, 400, "BAD_REQUEST", "Application ID required");

    const app = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) });

    if (!app) return sendError(res, 404, "NOT_FOUND", "Application not found");

    if (app.currentStage !== "KYC")
      return sendError(res, 400, "STAGE_MISMATCH", "Complete Info first");

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          kycDetails: req.body,
          currentStatus: "Pending Admin Approval",
          updatedAt: new Date(),
        },
      },
    );

    await pushAudit(db, app, "KYC-Pending");

    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/applications/kyc/complete:
 *   put:
 *     summary: Complete KYC and move to Underwriting
 *     tags: [Applications]
 *     parameters:
 *       - in: query
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: KYC completed
 */

/**
 * ===================================================
 * KYC COMPLETE → Underwriting
 * ===================================================
 */
router.put("/kyc/complete", async (req, res) => {
  try {
    const db = await connect();
    const id = req.query.id as string;
    const { result, rejectionReason } = req.body;

    const app = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) });

    if (!app) return sendError(res, 404, "NOT_FOUND", "Application not found");

    if (result === "Approved" || result === "Verified") {
      await db.collection("applications").updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            currentStage: "Underwriting",
            currentStatus: "KYC Approved",
            kycResult: "Approved",
            updatedAt: new Date(),
          },
        },
      );

      await pushAudit(db, app, "KYC Approved");
      return res.json({ success: true });
    }

    if (!rejectionReason)
      return sendError(res, 400, "BAD_REQUEST", "Rejection reason required");

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          currentStatus: "KYC Rejected",
          rejectionReason,
          kycResult: "Approved",
          updatedAt: new Date(),
        },
      },
    );

    await pushAudit(db, app, "KYC Rejected", { rejectionReason });

    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/applications/{id}/underwriting/complete:
 *   put:
 *     summary: Complete underwriting and move to Decision
 *     tags: [Applications]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Underwriting completed
 */

/**
 * ===================================================
 * UNDERWRITING COMPLETE → Decision
 * ===================================================
 */
router.put("/:id/underwriting/complete", async (req, res) => {
  try {
    const db = await connect();
    const id = req.params.id;
    const { decision, riskScore, monthlyIncome, loanAmount } = req.body;

    const app = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) });

    if (!app) return sendError(res, 404, "NOT_FOUND", "Application not found");

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          underwriting: { monthlyIncome, loanAmount, riskScore, decision },
          currentStage: "Decision",
          currentStatus: "In Progress",
          updatedAt: new Date(),
        },
      },
    );

    await pushAudit(db, app, "Decision", { decision });

    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/applications/{id}/decision/approve:
 *   post:
 *     summary: Approve final decision
 *     tags: [Applications]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Application approved
 */

/**
 * ===================================================
 * FINAL DECISION APPROVE
 * ===================================================
 */
router.post("/:id/decision/approve", async (req, res) => {
  try {
    const db = await connect();
    const id = req.params.id;
    const { reason } = req.body;

    const app = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) });

    if (!app) return sendError(res, 404, "NOT_FOUND", "Application not found");

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          "decision.status": "Approved",
          "decision.reason": reason,
          currentStatus: "Approved",
          updatedAt: new Date(),
        },
      },
    );

    await pushAudit(db, app, "Approved", { reason });

    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});
/**
 * @swagger
 * /api/applications/{id}/audit:
 *   get:
 *     summary: Get audit trail
 *     tags: [Audit]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Audit logs fetched
 */

/**
 * ===================================================
 * GET AUDIT LOGS
 * ===================================================
 */
router.get("/:id/audit", async (req: Request, res: Response) => {
  try {
    const db = await connect();

    const logs = await db
      .collection("audit_logs")
      .find({ appId: new ObjectId(req.params.id) })
      .sort({ timestamp: 1 })
      .toArray();

    return res.json({ success: true, data: logs });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "SERVER_ERROR", "Server error");
  }
});

export default router;
