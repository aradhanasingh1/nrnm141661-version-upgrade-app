import { Router } from 'express'
import { ObjectId } from 'mongodb'
import { connect } from '../services/mongodb'
import { CreditApplication } from '../models/CreditApplication'
import { z } from 'zod'

const router = Router()
const COLLECTION = 'credit_applications'

/* ======================================================
   🔥 AUDIT HELPER (ADDED ONLY)
====================================================== */

const addAuditEntry = async (
  db: any,
  id: string,
  action: string,
  oldStage: string,
  newStage: string,
  actor: string
) => {
  await db.collection(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    {
      $push: {
        audit: {
          action,
          oldStage,
          newStage,
          actor,
          timestamp: new Date()
        }
      }
    }
  )
}

/* ======================================================
   ZOD SCHEMAS
====================================================== */

const createApplicationSchema = z.object({
  applicantName: z.string().min(1, 'Applicant name is required'),
  email: z.string().email('Invalid email'),
  mobile: z.string().min(10, 'Mobile number is required'),

  loanAmount: z.coerce.number().min(1, 'Loan amount is required'),
  annualIncome: z.coerce.number().min(1, 'Annual income is required'),

  loanType: z.string().min(1, 'Loan type is required'),
  employmentType: z.string().min(1, 'Employment type is required'),
  purpose: z.string().min(1, 'Purpose is required')
})

/* 🔥 INFO now stores dynamic ID */
const updateInfoSchema = z.object({
  address: z.string().min(1, 'Address is required'),
  dob: z.string().min(1, 'Date of birth is required'),
  idType: z.enum(['PAN', 'AADHAR', 'PASSPORT']),
  idNumber: z.string().min(1, 'ID Number is required')
})

const kycSubmitSchema = z.object({
  idType: z.enum(['PAN', 'AADHAR', 'PASSPORT']),
  idNumber: z.string().min(1, 'ID Number is required'),
  address: z.string().min(1, 'Address is required'),
  document: z.string().min(1, 'Document is required')
})

const kycCompleteSchema = z.object({
  result: z.enum(['VERIFIED', 'FAILED'])
})

const underwritingSchema = z.object({
  income: z.coerce.number().min(0),
  expenses: z.coerce.number().min(0),
  creditScore: z.coerce.number().min(300).max(900)
})


/* ======================================================
   CREATE APPLICATION
====================================================== */
router.post('/', async (req, res) => {
  try {
    const validation = createApplicationSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validation.error.flatten()
      })
    }

    const db = await connect()

    const application: CreditApplication = {
      id: new ObjectId().toHexString(),
      ...validation.data,
      status: 'CREATED',
      stage: 'INFO',
      createdAt: new Date()
    }

    const result = await db.collection(COLLECTION).insertOne(application)

    /* 🔥 AUDIT ADDITION */
await addAuditEntry(
  db,
  result.insertedId.toString(),
  'APPLICATION_CREATED',
  'NONE',
  'INFO',
  'SYSTEM'
)

    res.status(201).json({
      id: result.insertedId,
      ...application
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to create application' })
  }
})

/* ======================================================
   GET ALL
====================================================== */
router.get('/', async (_req, res) => {
  try {
    const db = await connect()

    const apps = await db
      .collection(COLLECTION)
      .find({})
      .sort({ createdAt: -1 })
      .toArray()

    res.json(apps)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch applications' })
  }
})

/* ======================================================
   GET BY ID
====================================================== */
router.get('/:id', async (req, res) => {
  try {
    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid application id' })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({ message: 'Application not found' })
    }

    res.json(app)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch application' })
  }
})

/* ======================================================
   UPDATE INFO (Now stores dynamic ID)
====================================================== */
router.put('/:id/info', async (req, res) => {
  try {
    const validation = updateInfoSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        errors: validation.error.flatten()
      })
    }

    const role = req.headers['x-role']

    if (role !== 'AGENT') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Only AGENT can update info'
      })
    }

    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔥 Stage guard
    if (app.stage !== 'INFO') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `Info cannot be updated at stage ${app.stage}`
      })
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          info: validation.data,
          status: 'IN_PROGRESS',
          stage: 'KYC'
        }
      }
    )

    /* 🔥 AUDIT ADDITION */
await addAuditEntry(
  db,
  id,
  'INFO_UPDATED',
  'INFO',
  'KYC',
  role as string
)

    res.json({
      success: true,
      message: 'Info updated successfully. Stage moved to KYC.'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Failed to update application info'
    })
  }
})


/* ======================================================
   KYC SUBMIT
====================================================== */
router.put('/:id/kyc/submit', async (req, res) => {
  try {
    const validation = kycSubmitSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        errors: validation.error.flatten()
      })
    }

    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    // 🔥 STEP 1: Fetch application first
    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔥 STEP 2: Stage Guardrail
    if (app.stage !== 'KYC') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `KYC cannot be submitted at stage ${app.stage}`
      })
    }

   // 🔥 STEP 3: Update KYC + Audit
   const role = req.headers['x-role']
await db.collection(COLLECTION).updateOne(
  { _id: new ObjectId(id) },
  {
    $set: {
      kyc: {
        ...validation.data,
        status: 'SUBMITTED'
      }
    },
    $push: {
      audit: {
        action: 'KYC_SUBMITTED',
        oldStage: app.stage,
        newStage: app.stage,
        actor: role,
        timestamp: new Date()
      }
    }
  }
)

    res.json({
      success: true,
      message: 'KYC submitted successfully'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Failed to submit KYC'
    })
  }
})


/* ======================================================
   KYC COMPLETE (Dynamic DB Validation)
====================================================== */
router.put('/:id/kyc/complete', async (req, res) => {
  try {
    const validation = kycCompleteSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        errors: validation.error.flatten()
      })
    }

    const db = await connect()
    const { id } = req.params
    const role = req.headers['x-role']

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔥 ROLE CHECK (ADMIN ONLY)
    if (role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Only ADMIN can complete KYC'
      })
    }

    // 🔥 STAGE CHECK
    if (app.stage !== 'KYC') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `KYC cannot be completed at stage ${app.stage}`
      })
    }

    // 🔥 STATUS CHECK (must be submitted)
    if (app.kyc?.status !== 'SUBMITTED') {
      return res.status(400).json({
        success: false,
        code: 'INVALID_STATUS',
        message: 'KYC must be SUBMITTED before completion'
      })
    }

    // 🔥 REAL DB VALIDATION
    const storedIdType = app.info?.idType
    const storedIdNumber = app.info?.idNumber
    const enteredIdType = app.kyc?.idType
    const enteredIdNumber = app.kyc?.idNumber

    let finalResult = validation.data.result

    if (
      storedIdType !== enteredIdType ||
      storedIdNumber !== enteredIdNumber
    ) {
      finalResult = 'FAILED'
    }

    const updateData: any = {
      'kyc.status': finalResult
    }

    if (finalResult === 'VERIFIED') {
      updateData.stage = 'UNDERWRITING'
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    /* 🔥 AUDIT ADDITION */
if (finalResult === 'VERIFIED' || finalResult === 'FAILED') {
  await addAuditEntry(
    db,
    id,
    finalResult === 'VERIFIED' ? 'KYC_VERIFIED' : 'KYC_FAILED',
    'KYC',
    finalResult === 'VERIFIED' ? 'UNDERWRITING' : 'KYC',
    role as string
  )
}

    res.json({
      success: true,
      message:
        finalResult === 'VERIFIED'
          ? 'KYC verified. Stage moved to UNDERWRITING.'
          : 'KYC failed due to ID mismatch.'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Failed to complete KYC'
    })
  }
})


/* ======================================================
   UNDERWRITING START 
====================================================== */

router.put('/:id/underwriting/start', async (req, res) => {
  try {
    const validation = underwritingSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        errors: validation.error.flatten()
      })
    }

    const db = await connect()
    const { id } = req.params
    const role = req.headers['x-role']

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔐 Role check (only AGENT submits underwriting)
    if (role !== 'AGENT') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Only AGENT can submit underwriting'
      })
    }

    // 🔥 Stage guardrail
    if (app.stage !== 'UNDERWRITING') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `Underwriting cannot be submitted at stage ${app.stage}`
      })
    }

    // 🔥 KYC must be VERIFIED
    if (app.kyc?.status !== 'VERIFIED') {
      return res.status(400).json({
        success: false,
        code: 'KYC_NOT_VERIFIED',
        message: 'KYC must be VERIFIED before underwriting'
      })
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          underwriting: {
            ...validation.data,
            status: 'SUBMITTED'
          }
        }
      }
    )

    /* 🔥 AUDIT ADDITION */
await addAuditEntry(
  db,
  id,
  'UNDERWRITING_SUBMITTED',
  'UNDERWRITING',
  'UNDERWRITING',
  role as string
)

    res.json({
      success: true,
      message: 'Underwriting submitted successfully.'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Failed to submit underwriting'
    })
  }
})


/* ======================================================
   UNDERWRITING COMPLETE 
====================================================== */

router.put('/:id/underwriting/complete', async (req, res) => {
  try {
    const role = req.headers['x-role']

    if (role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Only ADMIN can complete underwriting'
      })
    }

    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔥 Stage guard
    if (app.stage !== 'UNDERWRITING') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `Cannot complete underwriting at stage ${app.stage}`
      })
    }

    // 🔥 Must be submitted first
    if (app.underwriting?.status !== 'SUBMITTED') {
      return res.status(400).json({
        success: false,
        code: 'UNDERWRITING_NOT_SUBMITTED',
        message: 'Underwriting must be SUBMITTED before completion'
      })
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          'underwriting.status': 'COMPLETED',
          stage: 'DECISION'
        }
      }
    )

    /* 🔥 AUDIT ADDITION */
await addAuditEntry(
  db,
  id,
  'UNDERWRITING_COMPLETED',
  'UNDERWRITING',
  'DECISION',
  role as string
)

    res.json({
      success: true,
      message: 'Underwriting completed. Stage moved to DECISION.'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Failed to complete underwriting'
    })
  }
})


/* ======================================================
   DECISION APPROVE 
====================================================== */

router.post('/:id/decision/approve', async (req, res) => {
  try {
    const role = req.headers['x-role']

    if (role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Only ADMIN can approve'
      })
    }

    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔥 Must be at DECISION stage
    if (app.stage !== 'DECISION') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `Cannot approve at stage ${app.stage}`
      })
    }

    // 🔥 Underwriting must be completed
    if (app.underwriting?.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        code: 'UNDERWRITING_NOT_COMPLETED',
        message: 'Underwriting must be completed before approval'
      })
    }

    // 🔥 Prevent double decision
    if (app.decision?.status) {
      return res.status(400).json({
        success: false,
        code: 'ALREADY_DECIDED',
        message: 'Application decision already taken'
      })
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          decision: {
            status: 'APPROVED',
            decidedAt: new Date()
          },
          stage: 'COMPLETED',
          status: 'APPROVED'
        }
      }
    )

    /* 🔥 AUDIT ADDITION */
await addAuditEntry(
  db,
  id,
  'APPROVED',
  'DECISION',
  'COMPLETED',
  role as string
)

    res.json({
      success: true,
      message: 'Application Approved Successfully'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Approval failed'
    })
  }
})


/* ======================================================
   DECISION REJECT 
====================================================== */

router.post('/:id/decision/reject', async (req, res) => {
  try {
    const role = req.headers['x-role']
    const { reason } = req.body

    if (role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Only ADMIN can reject'
      })
    }

    if (!reason || reason.trim() === '') {
      return res.status(400).json({
        success: false,
        code: 'REASON_REQUIRED',
        message: 'Rejection reason is required'
      })
    }

    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid application id'
      })
    }

    const app = await db.collection(COLLECTION).findOne({
      _id: new ObjectId(id)
    })

    if (!app) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Application not found'
      })
    }

    // 🔥 Must be at DECISION stage
    if (app.stage !== 'DECISION') {
      return res.status(400).json({
        success: false,
        code: 'STAGE_MISMATCH',
        message: `Cannot reject at stage ${app.stage}`
      })
    }

    // 🔥 Underwriting must be completed
    if (app.underwriting?.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        code: 'UNDERWRITING_NOT_COMPLETED',
        message: 'Underwriting must be completed before rejection'
      })
    }

    // 🔥 Prevent double decision
    if (app.decision?.status) {
      return res.status(400).json({
        success: false,
        code: 'ALREADY_DECIDED',
        message: 'Application decision already taken'
      })
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          decision: {
            status: 'REJECTED',
            reason: reason.trim(),
            decidedAt: new Date()
          },
          stage: 'COMPLETED',
          status: 'REJECTED'
        }
      }
    )

    /* 🔥 AUDIT ADDITION */
await addAuditEntry(
  db,
  id,
  'REJECTED',
  'DECISION',
  'COMPLETED',
  role as string
)

    res.json({
      success: true,
      message: 'Application Rejected'
    })

  } catch (err) {
    console.error(err)
    res.status(500).json({
      success: false,
      code: 'SERVER_ERROR',
      message: 'Rejection failed'
    })
  }
})

/* ======================================================
   GET AUDIT
====================================================== */

router.get('/:id/audit', async (req, res) => {
  try {
    const db = await connect()
    const { id } = req.params

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid application id' })
    }

    const app = await db.collection(COLLECTION).findOne(
      { _id: new ObjectId(id) },
      { projection: { audit: 1 } }
    )

    if (!app) {
      return res.status(404).json({ message: 'Application not found' })
    }

    res.json({
      success: true,
      audit: app.audit || []
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch audit' })
  }
})


export default router
