import * as express from "express"
import { Response } from "express"
import { ObjectId } from "mongodb"
import { z } from "zod"

import auth from "../middleware/auth"
import { connect } from "../services/mongodb"

const router = express.Router()

/**
 * Enums
 */
const ApplicationTypeEnum = z.enum(["INDIVIDUAL", "BUSINESS"])
const ProductTypeEnum = z.enum(["ACCOUNT", "LOAN", "CARD", "INSURANCE"])

const CreateApplicationSchema = z.object({
  firstName: z.string().min(2).max(50),
  lastName: z.string().min(1).max(50),

  email: z.string().email(),
  phone: z.string().min(8).max(20),

  applicationType: ApplicationTypeEnum,
  productType: ProductTypeEnum,

  amountRequested: z.number().positive(),
  country: z.string().min(2).max(50)
})

/**
 * INFO STEP SCHEMA
 */
const InfoSchema = z.object({
  dob: z.string().min(4).max(30),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  maritalStatus: z.enum(["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"]),

  addressLine1: z.string().min(2).max(120),
  addressLine2: z.string().max(120).optional().nullable(),

  city: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  postalCode: z.string().min(3).max(20),

  country: z.string().min(2).max(50),

  employmentStatus: z.enum([
    "EMPLOYED",
    "SELF_EMPLOYED",
    "STUDENT",
    "UNEMPLOYED"
  ]),

  employerName: z.string().max(120).optional().nullable(),
  annualIncome: z.number().positive(),

  aadhaarNumber: z.string().min(12).max(12),
  panNumber: z.string().min(10).max(10),

  bankName: z.string().min(2).max(80),
  accountHolderName: z.string().min(2).max(80),
  accountNumber: z.string().min(6).max(30),
  ifscCode: z.string().min(6).max(20),

  nomineeName: z.string().min(2).max(80),
  nomineeRelation: z.string().min(2).max(40),
  nomineeDob: z.string().min(4).max(30)
})

/**
 * KYC STEP SCHEMA
 */
const KycSchema = z.object({
  idType: z.enum(["AADHAAR", "PAN", "PASSPORT", "DRIVING_LICENSE"]),
  idNumber: z.string().min(4).max(30),

  addressLine1: z.string().min(2).max(120),
  addressLine2: z.string().max(120).optional().nullable(),

  city: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  postalCode: z.string().min(3).max(20),
  country: z.string().min(2).max(50)
})

/**
 * UNDERWRITING SCHEMA
 */
const UnderwritingSchema = z.object({
  income: z.number().nonnegative(),
  expenses: z.number().nonnegative(),
  creditScore: z.number().min(300).max(900)
})

/**
 * DECISION SCHEMA
 */
const RejectSchema = z.object({
  reason: z.string().min(3).max(200)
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
  // UNDERWRITER can access all (for underwriting work)
  // Others only their own
  if (
    req.user.role !== "ADMIN" &&
    req.user.role !== "UNDERWRITER" &&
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

const addHistory = async (db: any, id: string, event: any) => {
  await db.collection("applications").updateOne(
    { _id: new ObjectId(id) },
    {
      $push: {
        history: {
          type: event.type,
          message: event.message || null,

          actorRole: event.actorRole,
          actorId: event.actorId,

          fromStage: event.fromStage || null,
          toStage: event.toStage || null,

          fromStatus: event.fromStatus || null,
          toStatus: event.toStatus || null,

          createdAt: new Date()
        }
      },
      $set: {
        updatedAt: new Date()
      }
    }
  )
}

/**
 * POST /api/applications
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

      firstName: parsed.data.firstName.trim(),
      lastName: parsed.data.lastName.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      phone: parsed.data.phone.trim(),

      applicationType: parsed.data.applicationType,
      productType: parsed.data.productType,
      amountRequested: parsed.data.amountRequested,
      country: parsed.data.country.trim(),

      currentStage: "INFO",
      currentStatus: "DRAFT",

      info: null,
      kyc: null,
      underwriting: null,
      decision: null,

      history: [],

      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection("applications").insertOne(doc)

    await addHistory(db, String(result.insertedId), {
      type: "APPLICATION_CREATED",
      message: "Application created",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: null,
      toStage: "INFO",
      fromStatus: null,
      toStatus: "DRAFT"
    })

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
 */
router.get("/", auth, async (req: any, res: Response) => {
  try {
    const db = await connect()

    const role = req.user.role

    let query: any = {}

    if (role === "ADMIN" || role === "UNDERWRITER") {
      query = {}
    } else {
      query = { userId: new ObjectId(req.user.id) }
    }

    const applications = await db
      .collection("applications")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray()

    return res.json({ success: true, applications })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

/**
 * GET /api/applications/:id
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

    return res.json({ success: true, application: appDoc })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Server error" })
  }
})

/**
 * PUT /api/applications/:id/info
 */
router.put("/:id/info", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()
    const { error, appDoc } = await ensureAppExistsAndAccess(db, req, id)

    if (error === "NOT_FOUND")
      return res.status(404).json({ message: "Not found" })
    if (error === "FORBIDDEN")
      return res.status(403).json({ message: "Forbidden" })

    if (rejectIfRejected(appDoc, res)) return

    if (
      appDoc.kyc?.status === "SUBMITTED" ||
      appDoc.kyc?.status === "COMPLETED"
    ) {
      return res.status(400).json({
        message: "INFO is locked after KYC submission."
      })
    }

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

    const fromStatus = appDoc.currentStatus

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

    await addHistory(db, id, {
      type: "INFO_SUBMITTED",
      message: "INFO step submitted",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: "INFO",
      toStage: "KYC",
      fromStatus,
      toStatus: "IN_PROGRESS"
    })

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
 * PUT /api/applications/:id/kyc/submit
 */
router.put("/:id/kyc/submit", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    const db = await connect()
    const { error, appDoc } = await ensureAppExistsAndAccess(db, req, id)

    if (error === "NOT_FOUND")
      return res.status(404).json({ message: "Not found" })
    if (error === "FORBIDDEN")
      return res.status(403).json({ message: "Forbidden" })

    if (rejectIfRejected(appDoc, res)) return

    if (appDoc.currentStage !== "KYC") {
      return res.status(400).json({
        message: `Cannot submit KYC. Current stage is ${appDoc.currentStage}`
      })
    }

    if (appDoc.kyc?.status === "SUBMITTED") {
      return res.status(400).json({ message: "KYC already submitted." })
    }

    if (appDoc.kyc?.status === "COMPLETED") {
      return res.status(400).json({ message: "KYC already completed." })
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

    await addHistory(db, id, {
      type: "KYC_SUBMITTED",
      message: "KYC submitted for verification",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: "KYC",
      toStage: "KYC",
      fromStatus: appDoc.currentStatus,
      toStatus: appDoc.currentStatus
    })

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
 * ADMIN ONLY
 */
router.put("/:id/kyc/complete", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Only ADMIN can approve/reject KYC"
      })
    }

    const db = await connect()
    const appDoc = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    if (!appDoc) return res.status(404).json({ message: "Not found" })

    if (appDoc.currentStatus === "REJECTED") {
      return res.status(400).json({
        message:
          "Application is REJECTED. Use Admin Retry to reset KYC first."
      })
    }

    if (appDoc.currentStage !== "KYC") {
      return res.status(400).json({
        message: `Cannot complete KYC. Current stage is ${appDoc.currentStage}`
      })
    }

    if (!appDoc.kyc) {
      return res.status(400).json({ message: "No KYC submitted yet" })
    }

    if (appDoc.kyc?.status !== "SUBMITTED") {
      return res.status(400).json({
        message: "KYC must be SUBMITTED before completion"
      })
    }

    if (appDoc.kyc?.verificationResult) {
      return res.status(400).json({ message: "KYC already completed" })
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

    await addHistory(db, id, {
      type: verified ? "KYC_VERIFIED" : "KYC_FAILED",
      message: verified
        ? "KYC verified successfully"
        : "KYC failed verification",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: "KYC",
      toStage: nextStage,
      fromStatus: appDoc.currentStatus,
      toStatus: nextStatus
    })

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
 * PUT /api/applications/:id/kyc/retry
 * ADMIN ONLY
 */
router.put("/:id/kyc/retry", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Only ADMIN can retry KYC" })
    }

    const db = await connect()
    const appDoc = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    if (!appDoc)
      return res.status(404).json({ message: "Application not found" })

    if (appDoc.currentStatus !== "REJECTED") {
      return res.status(400).json({
        message: "Retry allowed only when application is REJECTED"
      })
    }

    if (!appDoc.kyc) {
      return res.status(400).json({ message: "No KYC found to retry" })
    }

    if (appDoc.kyc?.status !== "COMPLETED") {
      return res.status(400).json({
        message: "Retry allowed only after KYC completion"
      })
    }

    if (appDoc.kyc?.verificationResult !== "FAILED") {
      return res.status(400).json({
        message: "Retry allowed only when KYC FAILED"
      })
    }

    const fromStage = appDoc.currentStage
    const fromStatus = appDoc.currentStatus

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          currentStage: "KYC",
          currentStatus: "IN_PROGRESS",
          kyc: null,
          updatedAt: new Date()
        }
      }
    )

    await addHistory(db, id, {
      type: "KYC_RETRY_ADMIN_OVERRIDE",
      message: "Admin reset KYC for retry",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage,
      toStage: "KYC",
      fromStatus,
      toStatus: "IN_PROGRESS"
    })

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
 * ✅ PUT /api/applications/:id/underwriting/start
 * UNDERWRITER ONLY
 */
router.put("/:id/underwriting/start", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    if (req.user.role !== "UNDERWRITER") {
      return res.status(403).json({
        message: "Only UNDERWRITER can start underwriting"
      })
    }

    const db = await connect()
    const appDoc = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    if (!appDoc) return res.status(404).json({ message: "Not found" })

    if (appDoc.currentStatus === "REJECTED") {
      return res.status(400).json({
        message: "Rejected application cannot be underwritten"
      })
    }

    if (appDoc.currentStage !== "UNDERWRITING") {
      return res.status(400).json({
        message: `Cannot start underwriting. Current stage is ${appDoc.currentStage}`
      })
    }

    const fromStatus = appDoc.currentStatus

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          underwriting: {
            status: "STARTED",
            startedAt: new Date(),
            completedAt: null,
            income: null,
            expenses: null,
            creditScore: null
          },
          updatedAt: new Date()
        }
      }
    )

    await addHistory(db, id, {
      type: "UNDERWRITING_STARTED",
      message: "Underwriting started",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: "UNDERWRITING",
      toStage: "UNDERWRITING",
      fromStatus,
      toStatus: fromStatus
    })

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
 * ✅ PUT /api/applications/:id/underwriting/complete
 * UNDERWRITER ONLY
 */
router.put(
  "/:id/underwriting/complete",
  auth,
  async (req: any, res: Response) => {
    const id = req.params.id

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid application id" })
    }

    try {
      if (req.user.role !== "UNDERWRITER") {
        return res.status(403).json({
          message: "Only UNDERWRITER can complete underwriting"
        })
      }

      const db = await connect()
      const appDoc = await db
        .collection("applications")
        .findOne({ _id: new ObjectId(id) })

      if (!appDoc) return res.status(404).json({ message: "Not found" })

      if (appDoc.currentStatus === "REJECTED") {
        return res.status(400).json({
          message: "Rejected application cannot be underwritten"
        })
      }

      if (appDoc.currentStage !== "UNDERWRITING") {
        return res.status(400).json({
          message: `Cannot complete underwriting. Current stage is ${appDoc.currentStage}`
        })
      }

      const raw = {
        income: Number(req.body?.income),
        expenses: Number(req.body?.expenses),
        creditScore: Number(req.body?.creditScore)
      }

      const parsed = UnderwritingSchema.safeParse(raw)

      if (!parsed.success) {
        return res.status(400).json({
          message: parsed.error.issues?.[0]?.message || "Invalid input",
          errors: parsed.error.issues
        })
      }

      const fromStatus = appDoc.currentStatus

      await db.collection("applications").updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            underwriting: {
              status: "COMPLETED",
              startedAt: appDoc.underwriting?.startedAt || new Date(),
              completedAt: new Date(),
              income: parsed.data.income,
              expenses: parsed.data.expenses,
              creditScore: parsed.data.creditScore
            },
            currentStage: "DECISION",
            currentStatus: "IN_PROGRESS",
            updatedAt: new Date()
          }
        }
      )

      await addHistory(db, id, {
        type: "UNDERWRITING_COMPLETED",
        message: "Underwriting completed",
        actorRole: req.user.role,
        actorId: req.user.id,
        fromStage: "UNDERWRITING",
        toStage: "DECISION",
        fromStatus,
        toStatus: "IN_PROGRESS"
      })

      const updated = await db
        .collection("applications")
        .findOne({ _id: new ObjectId(id) })

      return res.json({ success: true, application: updated })
    } catch (err) {
      console.error(err)
      return res.status(500).json({ message: "Server error" })
    }
  }
)

/**
 * ✅ POST /api/applications/:id/decision/approve
 * ADMIN ONLY
 */
router.post("/:id/decision/approve", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Only ADMIN can approve final decision"
      })
    }

    const db = await connect()
    const appDoc = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    if (!appDoc) return res.status(404).json({ message: "Not found" })

    if (appDoc.currentStatus === "REJECTED") {
      return res.status(400).json({
        message: "Rejected application cannot be approved"
      })
    }

    if (appDoc.currentStage !== "DECISION") {
      return res.status(400).json({
        message: `Cannot approve. Current stage is ${appDoc.currentStage}`
      })
    }

    const fromStatus = appDoc.currentStatus

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          decision: {
            status: "APPROVED",
            reason: null,
            decidedAt: new Date(),
            decidedByRole: req.user.role,
            decidedById: req.user.id
          },
          currentStatus: "APPROVED",
          updatedAt: new Date()
        }
      }
    )

    await addHistory(db, id, {
      type: "DECISION_APPROVED",
      message: "Application approved",
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: "DECISION",
      toStage: "DECISION",
      fromStatus,
      toStatus: "APPROVED"
    })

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
 * ✅ POST /api/applications/:id/decision/reject
 * ADMIN ONLY
 */
router.post("/:id/decision/reject", auth, async (req: any, res: Response) => {
  const id = req.params.id

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid application id" })
  }

  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Only ADMIN can reject final decision"
      })
    }

    const db = await connect()
    const appDoc = await db
      .collection("applications")
      .findOne({ _id: new ObjectId(id) })

    if (!appDoc) return res.status(404).json({ message: "Not found" })

    if (appDoc.currentStage !== "DECISION") {
      return res.status(400).json({
        message: `Cannot reject. Current stage is ${appDoc.currentStage}`
      })
    }

    const parsed = RejectSchema.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues?.[0]?.message || "Invalid reason",
        errors: parsed.error.issues
      })
    }

    const fromStatus = appDoc.currentStatus

    await db.collection("applications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          decision: {
            status: "REJECTED",
            reason: parsed.data.reason.trim(),
            decidedAt: new Date(),
            decidedByRole: req.user.role,
            decidedById: req.user.id
          },
          currentStatus: "REJECTED",
          updatedAt: new Date()
        }
      }
    )

    await addHistory(db, id, {
      type: "DECISION_REJECTED",
      message: parsed.data.reason.trim(),
      actorRole: req.user.role,
      actorId: req.user.id,
      fromStage: "DECISION",
      toStage: "DECISION",
      fromStatus,
      toStatus: "REJECTED"
    })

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
