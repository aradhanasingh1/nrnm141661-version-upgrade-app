import * as express from 'express'
import { Request, Response } from 'express'
import { connect } from '../services/mongodb'
import { v4 as uuidv4 } from 'uuid'
import { completeKycSchema, createApplicationSchema, submitKycSchema } from '../validations/appliction.schemas'
import { submitInfoSchema } from '../validations/appliction.schemas'
import { ZodError } from 'zod'

const router = express.Router()

/* ======================================================
   CREATE APPLICATION
====================================================== */
router.post('/create', async (req: Request, res: Response) => {
  try {
    const data = createApplicationSchema.parse(req.body)
    const db = await connect()

    const applicationNumber = `APP-${uuidv4()}`

    const application = {
      applicationNumber,
      ...data,
      purposeDescription: data.purposeDescription || '',
      currentStatus: 'SUBMITTED',
      currentStage: 'INFO',
      info: null, // initialize
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await db.collection('applications').insertOne(application)

    return res.status(201).json({
      success: true,
      message: 'Application created successfully',
      applicationNumber
    })

  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        message: err.errors[0].message
      })
    }

    console.error('Create application error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})

/* ======================================================
   GET ALL APPLICATIONS
====================================================== */
router.get('/applications', async (req: Request, res: Response) => {
  try {
    const db = await connect()

    const applications = await db
      .collection('applications')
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
        currentStatus: 1
      })
      .toArray()

    return res.status(200).json(applications)

  } catch (err) {
    console.error('Fetch applications error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})

/* ======================================================
   GET APPLICATION BY NUMBER
====================================================== */
router.get('/:applicationNumber', async (req: Request, res: Response) => {
  try {
    const { applicationNumber } = req.params
    const db = await connect()

    const application = await db
      .collection('applications')
      .findOne({ applicationNumber })

    if (!application) {
      return res.status(404).json({
        message: 'Application not found'
      })
    }

    return res.status(200).json(application)

  } catch (err) {
    console.error('Fetch application error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})

/* ======================================================
   SUBMIT INFO STAGE
====================================================== */

router.put('/:applicationNumber/info', async (req: Request, res: Response) => {

  try {
    // ✅ Validate input using Zod
    const validatedData = submitInfoSchema.parse(req.body)

    const { applicationNumber } = req.params
    const db = await connect()

    const application = await db
      .collection('applications')
      .findOne({ applicationNumber })

    if (!application) {
      return res.status(404).json({
        message: 'Application not found'
      })
    }

    if (application.currentStage !== 'INFO') {
      return res.status(400).json({
        message: 'Stage mismatch. Cannot submit info now.'
      })
    }

    await db.collection('applications').updateOne(
      { applicationNumber },
      {
        $set: {
          info: {
            dob: new Date(validatedData.dob),
            panNumber: validatedData.panNumber,
            employmentType: validatedData.employmentType,
            monthlyIncome: validatedData.monthlyIncome
          },
          currentStage: 'KYC',
          currentStatus: 'INFO_COMPLETED',
          updatedAt: new Date()
        }
      }
    )

    const updatedApplication = await db
      .collection('applications')
      .findOne({ applicationNumber })

    return res.status(200).json({ ...updatedApplication, message: 'Info submitted successfully' })

  } catch (err) {

    if (err instanceof ZodError) {
      return res.status(400).json({
        message: err.errors[0].message
      })
    }

    console.error('Info update error:', err)

    return res.status(500).json({
      message: 'Server error'
    })
  }
})

router.put('/:applicationNumber/kyc/submit', async (req: Request, res: Response) => {
  // console.log('Received KYC submit request for application:', req.params.applicationNumber)
  try {
    const { applicationNumber } = req.params
    const validatedData = submitKycSchema.parse(req.body)
    const db = await connect()

    const application = await db
      .collection('applications')
      .findOne({ applicationNumber })

    if (!application) {
      return res.status(404).json({ message: 'Application not found' })
    }

    if (application.currentStage !== 'KYC') {
      return res.status(400).json({ message: 'Stage mismatch' })
    }

    await db.collection('applications').updateOne(
      { applicationNumber },
      {
        $set: {
          kyc: {
            ...validatedData,
            status: 'SUBMITTED'
          },
          currentStatus: 'KYC_SUBMITTED',
          updatedAt: new Date()
        }
      }
    )

    const updated = await db.collection('applications')
      .findOne({ applicationNumber })

    return res.status(200).json({ ...updated, message: 'KYC submitted successfully' })

  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ message: err.errors[0].message })
    }

    return res.status(500).json({ message: 'Server error' })
  }
})


router.put('/:applicationNumber/kyc/complete', async (req: Request, res: Response) => {

  try {
    const { applicationNumber } = req.params

    // ✅ Validate input
    const validatedData = completeKycSchema.parse(req.body)

    const db = await connect()

    const application = await db
      .collection('applications')
      .findOne({ applicationNumber })

    if (!application) {
      return res.status(404).json({
        message: 'Application not found'
      })
    }

    // ✅ Ensure KYC was submitted
    if (!application.kyc || application.kyc.status !== 'SUBMITTED') {
      return res.status(400).json({
        message: 'KYC not submitted yet'
      })
    }

    // ✅ Decide next stage
    const isVerified = validatedData.result === 'VERIFIED'

    const nextStage = isVerified ? 'UNDERWRITING' : 'KYC'
    const nextStatus = isVerified ? 'KYC_VERIFIED' : 'KYC_FAILED'

    await db.collection('applications').updateOne(
      { applicationNumber },
      {
        $set: {
          'kyc.status': validatedData.result,
          'kyc.reviewedAt': new Date(),
          'kyc.reviewReason': validatedData.reason || null,
          currentStage: nextStage,
          currentStatus: nextStatus,
          updatedAt: new Date()
        }
      }
    )

    const updated = await db
      .collection('applications')
      .findOne({ applicationNumber })

    return res.status(200).json({
      message: `KYC ${validatedData.result}`,
      ...updated
    })

  } catch (err) {

    if (err instanceof ZodError) {
      return res.status(400).json({
        message: err.errors[0].message
      })
    }

    console.error('KYC complete error:', err)

    return res.status(500).json({
      message: 'Server error'
    })
  }
})


export default router
