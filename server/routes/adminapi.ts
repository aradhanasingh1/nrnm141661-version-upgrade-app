import * as express from 'express'
import { Request, Response } from 'express'
import { connect } from '../services/mongodb'
const router = express.Router()

/* ======================================================
   GET ALL USERS (role = user)
====================================================== */

router.get('/users', async (req: Request, res: Response) => {

  try {
    const db = await connect()

    const users = await db
      .collection('user')
      .find({ role: 'user' }) 
      .project({
            _id: 0,           
        email: 1,
        role: 1,
        createdAt: 1
      })
      .sort({ createdAt: -1 })
      .toArray()

    return res.status(200).json(users)

  } catch (err) {
    console.error('Fetch users error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})

/* ======================================================
   fetching KYC applications for admin dashboard
====================================================== */
router.get('/kyc-applications', async (req: Request, res: Response) => {

  try {
    const db = await connect()

    const applications = await db
      .collection('applications')
      .find({
        currentStage: 'KYC',
        'kyc.status': 'SUBMITTED'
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
        updatedAt: 1
      })
      .toArray()

    return res.status(200).json(applications)

  } catch (err) {
    console.error('Admin fetch KYC applications error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})


/* ======================================================
   fetching Underwriting applications for admin dashboard
====================================================== */
router.get('/underwriting-applications', async (req: Request, res: Response) => {

  try {
    const db = await connect()

    const applications = await db
      .collection('applications')
      .find({
        currentStage: 'UNDERWRITING',
        'underwriting.status': 'SUBMITTED'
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
        updatedAt: 1
      })
      .toArray()

    return res.status(200).json(applications)

  } catch (err) {
    console.error('Admin fetch Underwriting applications error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})

/* ======================================================
   fetching Decision applications for admin dashboard
====================================================== */
router.get('/decision-applications', async (req: Request, res: Response) => {

  try {
    const db = await connect()

    const applications = await db
      .collection('applications')
      .find({
        currentStage: 'DECISION',
        'underwriting.status': 'APPROVED'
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
        updatedAt: 1
      })
      .toArray()

    return res.status(200).json(applications)

  } catch (err) {
    console.error('Admin fetch Decision applications error:', err)
    return res.status(500).json({
      message: 'Server error'
    })
  }
})



export default router

