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
 * INFO STEP SCHEMA (Day 4)
 */
const InfoSchema = z.object({
  // Personal
  dob: z.string().min(4, "DOB is required").max(30),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  maritalStatus: z.enum(["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"]),

  // Address
  addressLine1: z.string().min(2, "Address Line 1 is required").max(120),
  addressLine2: z.string().max(120).optional().nullable(),

  city: z.string().min(2, "City is required").max(60),
  state: z.string().min(2, "State is required").max(60),
  postalCode: z.string().min(3, "Postal Code is required").max(20),

  country: z.string().min(2, "Country is required").max(50),

  // Employment
  employmentStatus: z.enum([
    "EMPLOYED",
    "SELF_EMPLOYED",
    "STUDENT",
    "UNEMPLOYED"
  ]),

  employerName: z.string().max(120).optional().nullable(),

  annualIncome: z.number().positive("Annual income must be > 0"),

  // Govt IDs
  aadhaarNumber: z
    .string()
    .min(12, "Aadhaar number must be 12 digits")
    .max(12, "Aadhaar number must be 12 digits"),
  panNumber: z
    .string()
    .min(10, "PAN must be 10 characters")
    .max(10, "PAN must be 10 characters"),

  // Bank
  bankName: z.string().min(2, "Bank name is required").max(80),
  accountHolderName: z
    .string()
    .min(2, "Account holder name is required")
    .max(80),
  accountNumber: z.string().min(6, "Account number is required").max(30),
  ifscCode: z.string().min(6, "IFSC code is required").max(20),

  // Nominee
  nomineeName: z.string().min(2, "Nominee name is required").max(80),
  nomineeRelation: z.string().min(2, "Nominee relation is required").max(40),
  nomineeDob: z.string().min(4, "Nominee DOB is required").max(30)
})

/**
 * KYC STEP SCHEMA (Day 5)
 */
const KycSchema = z.object({
  idType: z.enum(["AADHAAR", "PAN", "PASSPORT", "DRIVING_LICENSE"]),
  idNumber: z.string().min(4, "ID Number is required").max(30),

  addressLine1: z.string().min(2, "Address Line 1 is required").max(120),
  addressLine2: z.string().max(120).optional().nullable(),

  city: z.string().min(2, "City is required").max(60),
  state: z.string().min(2, "State is required").max(60),
  postalCode: z.string().min(3, "Postal Code is required").max(20),
  country: z.string().min(2, "Country is required").max(50)
})

/**
 * Helpers
 */
const ensureAppExistsAndAccess = async (db: any, req: any, id: string) => {
  const appDoc = await db
    .collection("applications")
    .findOne({ _id: new ObjectId(id) })

  if (!appDoc) return { error: "NOT_FOUND", appDoc: null }

  // ADMIN can access all
  // Others only their own
  if (
    req.user.role !== "ADMIN" &&
    String(appDoc.userId) !== String(req.user.id)
  ) {
    return { error: "FORBIDDEN", appDoc: null }
  }

  return { error: null, appDoc }
}

const rejectIfRejected = (appDoc: any, res: Response) => {
  if (appDoc.currentStatus === "REJECTED") {
    res.status(400).json({
      message: "Application is rejected. No further updates allowed."
    })
    return true
  }
  return false
}

/**
 * POST /api/applications
 * Create a new application
 */
router.post("/", auth, async (req: any, res: Response) => {
  try {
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
    const query = role === "ADMIN" ? {} : { userId: new ObjectId(req.user.id) }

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
 * Get one application
 */
router.get("/:id", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()
    const { error, appDoc } = await ensureAppExistsAndAccess(db, req, id)

    if (error === "NOT_FOUND") {
      return res.status(404).json({ message: "Application not found" })
    }

    if (error === "FORBIDDEN") {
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

/**
 * PUT /api/applications/:id/info
 * Save Info step and advance stage -> KYC
 */
router.put("/:id/info", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()
    const { error, appDoc } = await ensureAppExistsAndAccess(db, req, id)

    if (error === "NOT_FOUND") {
      return res.status(404).json({ message: "Application not found" })
    }

    if (error === "FORBIDDEN") {
      return res.status(403).json({ message: "Forbidden" })
    }

    if (rejectIfRejected(appDoc, res)) return

    if (appDoc.currentStage !== "INFO") {
      return res.status(400).json({
        message: `Cannot submit Info. Current stage is ${appDoc.currentStage}`
      })
    }

    const raw = {
      ...req.body,
      annualIncome: Number(req.body?.annualIncome),

      addressLine2:
        req.body?.addressLine2 === "" ? null : req.body?.addressLine2,

      employerName:
        req.body?.employerName === "" ? null : req.body?.employerName
    }

    const parsed = InfoSchema.safeParse(raw)

    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues?.[0]?.message || "Invalid input",
        errors: parsed.error.issues
      })
    }

    const infoPayload = {
      dob: parsed.data.dob.trim(),
      gender: parsed.data.gender,
      maritalStatus: parsed.data.maritalStatus,

      addressLine1: parsed.data.addressLine1.trim(),
      addressLine2: parsed.data.addressLine2
        ? parsed.data.addressLine2.trim()
        : null,

      city: parsed.data.city.trim(),
      state: parsed.data.state.trim(),
      postalCode: parsed.data.postalCode.trim(),
      country: parsed.data.country.trim(),

      employmentStatus: parsed.data.employmentStatus,
      employerName: parsed.data.employerName
        ? parsed.data.employerName.trim()
        : null,

      annualIncome: parsed.data.annualIncome,

      aadhaarNumber: parsed.data.aadhaarNumber.trim(),
      panNumber: parsed.data.panNumber.trim().toUpperCase(),

      bankName: parsed.data.bankName.trim(),
      accountHolderName: parsed.data.accountHolderName.trim(),
      accountNumber: parsed.data.accountNumber.trim(),
      ifscCode: parsed.data.ifscCode.trim().toUpperCase(),

      nomineeName: parsed.data.nomineeName.trim(),
      nomineeRelation: parsed.data.nomineeRelation.trim(),
      nomineeDob: parsed.data.nomineeDob.trim(),

      submittedAt: new Date()
    }

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          info: infoPayload,
          currentStage: "KYC",
          currentStatus: "IN_PROGRESS",
          updatedAt: new Date()
        }
      }
    )

    const updated = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    return res.json({
      success: true,
      application: updated
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

/**
 * PUT /api/applications/:id/kyc/submit
 * Submit KYC data (status -> SUBMITTED)
 */
router.put("/:id/kyc/submit", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()
    const { error, appDoc } = await ensureAppExistsAndAccess(db, req, id)

    if (error === "NOT_FOUND") {
      return res.status(404).json({ message: "Application not found" })
    }

    if (error === "FORBIDDEN") {
      return res.status(403).json({ message: "Forbidden" })
    }

    if (rejectIfRejected(appDoc, res)) return

    if (appDoc.currentStage !== "KYC") {
      return res.status(400).json({
        message: `Cannot submit KYC. Current stage is ${appDoc.currentStage}`
      })
    }

    const raw = {
      ...req.body,
      addressLine2:
        req.body?.addressLine2 === "" ? null : req.body?.addressLine2
    }

    const parsed = KycSchema.safeParse(raw)

    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues?.[0]?.message || "Invalid input",
        errors: parsed.error.issues
      })
    }

    const payload = {
      idType: parsed.data.idType,
      idNumber: parsed.data.idNumber.trim(),

      addressLine1: parsed.data.addressLine1.trim(),
      addressLine2: parsed.data.addressLine2
        ? parsed.data.addressLine2.trim()
        : null,

      city: parsed.data.city.trim(),
      state: parsed.data.state.trim(),
      postalCode: parsed.data.postalCode.trim(),
      country: parsed.data.country.trim(),

      status: "SUBMITTED",
      verificationResult: null,

      submittedAt: new Date(),
      completedAt: null
    }

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          kyc: payload,
          updatedAt: new Date()
        }
      }
    )

    const updated = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    return res.json({ success: true, application: updated })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

/**
 * PUT /api/applications/:id/kyc/complete
 * Simulate verification success/failure
 */
router.put("/:id/kyc/complete", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()
    const { error, appDoc } = await ensureAppExistsAndAccess(db, req, id)

    if (error === "NOT_FOUND") {
      return res.status(404).json({ message: "Application not found" })
    }

    if (error === "FORBIDDEN") {
      return res.status(403).json({ message: "Forbidden" })
    }

    if (rejectIfRejected(appDoc, res)) return

    if (appDoc.currentStage !== "KYC") {
      return res.status(400).json({
        message: `Cannot complete KYC. Current stage is ${appDoc.currentStage}`
      })
    }

    if (!appDoc.kyc || appDoc.kyc?.status !== "SUBMITTED") {
      return res.status(400).json({
        message: "Submit KYC first before completing"
      })
    }

    const verified = Boolean(req.body?.verified)

    const newKyc = {
      ...appDoc.kyc,
      status: "COMPLETED",
      verificationResult: verified ? "VERIFIED" : "FAILED",
      completedAt: new Date()
    }

    const nextStage = verified ? "UNDERWRITING" : "KYC"
    const nextStatus = verified ? "IN_PROGRESS" : "REJECTED"

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          kyc: newKyc,
          currentStage: nextStage,
          currentStatus: nextStatus,
          updatedAt: new Date()
        }
      }
    )

    const updated = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    return res.json({ success: true, application: updated })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

export default router
