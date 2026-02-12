
import { z } from 'zod'

const trimString = (val: unknown) =>
  typeof val === 'string' ? val.trim() : val

const lowerTrimString = (val: unknown) =>
  typeof val === 'string' ? val.trim().toLowerCase() : val


// schema for validating application creation
export const createApplicationSchema = z.object({
  applicantName: z.preprocess(
    trimString,
    z.string().min(1, 'Applicant name is required')
  ),

  applicantEmail: z.preprocess(
    lowerTrimString,
    z.string().email('Invalid email')
  ),

  applicantPhone: z.preprocess(
    trimString,
    z.string().regex(/^[0-9]{10}$/, 'Phone must be 10 digits')
  ),

  amount: z.preprocess(
    val => Number(val),
    z.number().positive('Amount must be a positive number')
  ),

  currency: z.preprocess(
    trimString,
    z.string().min(1, 'Currency is required')
  ),

  applicationType: z.preprocess(
    trimString,
    z.string().min(1, 'Application type is required')
  ),

  purpose: z.preprocess(
    trimString,
    z.string().min(1, 'Purpose is required')
  ),

  purposeDescription: z.preprocess(
    trimString,
    z.string().optional()
  )
})

// scehma for validating info stage submission
export const submitInfoSchema = z.object({
  dob: z.string({
    required_error: 'Date of birth is required'
  }),

  panNumber: z
    .string({
      required_error: 'PAN number is required'
    })
    .min(10, 'PAN number must be at least 10 characters'),

  employmentType: z.enum(['SALARIED', 'SELF_EMPLOYED', 'BUSINESS_OWNER', 'FREELANCER', 'STUDENT', 'RETIRED', 'UNEMPLOYED'], {
    required_error: 'Employment type is required'
  }),

  monthlyIncome: z
    .number({
      required_error: 'Monthly income is required'
    })
    .positive('Monthly income must be greater than 0')
})

export const submitKycSchema = z.object({
  idType: z.enum(['AADHAR', 'PAN', 'PASSPORT'], {
    required_error: 'ID type is required'
  }),
  idNumber: z.string().min(4, 'ID number is required'),
  address: z.string().min(5, 'Address is required')
})

export const completeKycSchema = z.object({
  result: z.enum(['VERIFIED', 'FAILED']),
  reason: z.string().optional().nullable()
})