import express, { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { connect } from "../services/mongodb";
import upload from "../middleware/multerConfig";

const router = express.Router();

/**
 * ===============================
 * GET all applications OR single
 * ===============================
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    if (req.query.id) {
      const app = await appsCollection.findOne({
        _id: new ObjectId(req.query.id as string),
      });

      if (!app) {
        return res.status(404).json({ error: "Application not found" });
      }

      return res.json(app);
    }

    const apps = await appsCollection.find({}).toArray();
    return res.json(apps);
  } catch (err) {
    console.error("Error fetching applications:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * ===============================
 * CREATE application
 * ===============================
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const newApp = {
      ...req.body,
      currentStage: req.body.currentStage || "Info",
      currentStatus: req.body.currentStatus || "In Progress",
      createdBy: req.body.createdBy || "user",
      createdUsername: req.body.createdUsername || "unknown", // exact username

      createdAt: new Date(),
    };

    const result = await appsCollection.insertOne(newApp);

    return res.status(201).json({
      message: "Application created successfully",
      insertedId: result.insertedId,
    });
  } catch (err) {
    console.error("Error creating application:", err);
    return res.status(500).json({ error: "Server error" });
  }
});
/**
 * ===============================
 * UPDATE full application
 * ===============================
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const result = await appsCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          ...req.body,
          updatedAt: new Date(), // ✅ CORRECT
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.json({ message: "Application updated successfully" });
  } catch (err) {
    console.error("Error updating application:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * ===============================
 * UPDATE stage + status only
 * ===============================
 */
router.patch("/:id/stage", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const { currentStage, currentStatus } = req.body;

    const result = await appsCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          currentStage,
          currentStatus,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.json({ message: "Stage updated successfully" });
  } catch (err) {
    console.error("Error updating stage:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * ===============================
 * UPDATE Info & Move to KYC
 * ===============================
 */
router.put("/:id/info", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const updateData = {
      ...req.body,
      currentStage: "KYC",
      currentStatus: "In Progress",
      updatedAt: new Date(),
    };

    const result = await appsCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: updateData },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.json({ message: "Info updated successfully" });
  } catch (err) {
    console.error("Error updating info:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * ===============================
 * SUBMIT KYC (with file upload)
 * ===============================
 */
router.put(
  "/kyc/submit",
  upload.single("document"),
  async (req: Request, res: Response) => {
    try {
      const db = await connect();
      const appsCollection = db.collection("applications");

      const id = req.query.id as string;
      const { verificationResult } = req.body;

      if (!id) {
        return res.status(400).json({ error: "Application ID is required" });
      }

      if (!verificationResult) {
        return res.status(400).json({ error: "Verification result required" });
      }

      const fileData = req.file
        ? {
            filename: req.file.filename,
            originalname: req.file.originalname,
            path: req.file.path,
          }
        : null;

      // 👇 SELF FAILED CASE
      if (verificationResult === "Failed") {
        await appsCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              currentStage: "KYC",
              currentStatus: "Self Verification Failed",
              updatedAt: new Date(),
            },
          },
        );

        return res.json({ message: "Self verification failed." });
      }

      // 👇 SELF VERIFIED → SEND TO ADMIN
      const updateData = {
        kycDetails: {
          idType: req.body.idType,
          idNumber: req.body.idNumber,
          address: req.body.address,
          document: fileData,
        },
        verificationStatus: verificationResult, // <---- ADD THIS
        currentStage: "KYC",
        currentStatus: "Pending Admin Approval",
        rejectionReason: null,
        updatedAt: new Date(),
        submittedBy: "user", // <-- ADD THIS (who submitted KYC)
      };

      await appsCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updateData },
      );

      return res.json({
        message: "KYC submitted. Waiting for admin approval.",
      });
    } catch (err) {
      console.error("KYC Submit Error:", err);
      return res.status(500).json({ error: "Server error" });
    }
  },
);

/**
 * ===============================
 * COMPLETE KYC
 * ===============================
 */
router.put("/kyc/complete", async (req: Request, res: Response) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const id = req.query.id as string;
    const { result, rejectionReason } = req.body;

    if (!id) {
      return res.status(400).json({ error: "Application ID is required" });
    }

    if (!result) {
      return res.status(400).json({ error: "Result is required" });
    }

    // 👇 APPROVED
    if (result === "Approved" || result === "Verified") {
      await appsCollection.updateOne(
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

      return res.json({ message: "KYC approved successfully" });
    }

    // 👇 REJECTED (Reason Mandatory)
    if (!rejectionReason) {
      return res.status(400).json({ error: "Rejection reason is mandatory" });
    }

    await appsCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          currentStage: "KYC",
          currentStatus: "KYC Rejected",
          kycResult: "Rejected",
          rejectionReason,
          updatedAt: new Date(),
        },
      },
    );

    return res.json({ message: "KYC rejected successfully" });
  } catch (err) {
    console.error("KYC Complete Error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});
router.put("/:id/underwriting/start", async (req: Request, res: Response) => {
  const db = await connect();
  await db.collection("applications").updateOne(
    { _id: new ObjectId(req.params.id) },
    {
      $set: {
        currentStage: "Underwriting",
        currentStatus: "In Progress",
        updatedAt: new Date(),
      },
    },
  );
  res.json({ message: "Underwriting started" });
});

// Complete Underwriting
router.put(
  "/:id/underwriting/complete",
  async (req: Request, res: Response) => {
    try {
      const db = await connect();
      const { decision, riskScore, monthlyIncome, loanAmount } = req.body;

      if (!decision || !riskScore)
        return res
          .status(400)
          .json({ error: "Decision and riskScore required" });

      const updateData = {
        underwriting: { monthlyIncome, loanAmount, riskScore, decision },
        currentStage: "Decision", // next stage
        currentStatus: "In Progress", // always in progress at Decision
        updatedAt: new Date(),
      };

      const result = await db
        .collection("applications")
        .updateOne({ _id: new ObjectId(req.params.id) }, { $set: updateData });

      if (result.matchedCount === 0)
        return res.status(404).json({ error: "Application not found" });

      res.json({ message: "Underwriting completed successfully" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Server error" });
    }
  },
);

// Approve KYC
router.patch("/:id/approve", async (req, res) => {
  try {
    const db = await connect();
    const result = await db.collection("applications").updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          currentStage: "Underwriting", // move stage forward
          currentStatus: "In Progress", // top-level status
          kycStatus: "Approved", // new field for KYC card
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    res.json({ message: "KYC approved, moved to Underwriting" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Reject KYC
router.patch("/:id/reject", async (req, res) => {
  try {
    const db = await connect();
    const result = await db.collection("applications").updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          currentStage: "KYC", // stay in KYC
          currentStatus: "Rejected", // top-level status
          kycStatus: "Rejected", // new field for KYC card
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    res.json({ message: "KYC rejected" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});
// POST /applications/:id/decision/approve
router.post("/:id/decision/approve", async (req: Request, res: Response) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: "Reason is required" });

    const db = await connect();
    const result = await db.collection("applications").updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          "underwriting.currentStatus": "Approved",
          "decision.status": "Approved",
          "decision.reason": reason,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0)
      return res.status(404).json({ error: "Application not found" });
    res.json({ message: "Application approved successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});
// POST /applications/:id/decision/reject
router.post("/:id/decision/reject", async (req: Request, res: Response) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: "Reason is required" });

    const db = await connect();
    const result = await db.collection("applications").updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          "underwriting.currentStatus": "Rejected",
          "decision.status": "Rejected",
          "decision.reason": reason,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0)
      return res.status(404).json({ error: "Application not found" });
    res.json({ message: "Application rejected successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
