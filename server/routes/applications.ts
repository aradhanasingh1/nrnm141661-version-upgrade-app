import * as express from "express"
import { Response } from "express"
import { ObjectId } from "mongodb"
import { z } from "zod"

import auth from "../middleware/auth"
import { connect } from "../services/mongodb"

const router = express.Router()

/**
 * MVSI-like enums
 */
const ApplicationTypeEnum = z.enum(["INDIVIDUAL", "BUSINESS"])
const ProductTypeEnum = z.enum(["ACCOUNT", "LOAN", "CARD", "INSURANCE"])

const CreateApplicationSchema = z.object({
  firstName: z.string().min(2, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),

  email: z.string().email("Invalid email"),
  phone: z.string().min(8, "Phone must be valid").max(20),

  applicationType: ApplicationTypeEnum,
  productType: ProductTypeEnum,

  amountRequested: z.number().positive("Amount must be > 0"),
  country: z.string().min(2, "Country is required").max(50)
})

/**
 * POST /api/applications
 * Create a new credit/onboarding application
 */
router.post("/", auth, async (req: any, res: Response) => {
  try {
    // because frontend sends JSON, amountRequested might come as string
    const raw = {
      ...req.body,
      amountRequested: Number(req.body?.amountRequested)
    }

    const parsed = CreateApplicationSchema.safeParse(raw)

    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues?.[0]?.message || "Invalid input",
        errors: parsed.error.issues
      })
    }

    const db = await connect()

    const doc = {
      userId: new ObjectId(req.user.id),

      // Applicant
      firstName: parsed.data.firstName.trim(),
      lastName: parsed.data.lastName.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      phone: parsed.data.phone.trim(),

      // Application
      applicationType: parsed.data.applicationType,
      productType: parsed.data.productType,
      amountRequested: parsed.data.amountRequested,
      country: parsed.data.country.trim(),

      // Workflow
      currentStage: "INFO",
      currentStatus: "DRAFT",

      // Later steps (Day 4-7)
      info: null,
      kyc: null,
      underwriting: null,
      decision: null,

      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection("applications").insertOne(doc)

    return res.json({
      success: true,
      applicationId: result.insertedId
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

/**
 * GET /api/applications
 * List all applications for current user
 */
router.get("/", auth, async (req: any, res: Response) => {
  try {
    const db = await connect()

    const role = req.user.role

    // USER/UNDERWRITER => only their applications
    // ADMIN => can see all
    const query =
      role === "ADMIN" ? {} : { userId: new ObjectId(req.user.id) }

    const applications = await db
      .collection("applications")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray()

    return res.json({
      success: true,
      applications
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

/**
 * GET /api/applications/:id
 * Get one application by id
 */
router.get("/:id", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()

    const appDoc = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    if (!appDoc) {
      return res.status(404).json({ message: "Application not found" })
    }

    // Security:
    // ADMIN can view all
    // Others only their own
    if (
      req.user.role !== "ADMIN" &&
      String(appDoc.userId) !== String(req.user.id)
    ) {
      return res.status(403).json({ message: "Forbidden" })
    }

    return res.json({
      success: true,
      application: appDoc
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

export default router
