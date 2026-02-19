
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Grid,
  Divider,
  Paper,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField
} from '@material-ui/core'

import { Snackbar, CircularProgress } from '@material-ui/core'
import PersonIcon from '@material-ui/icons/Person';
import InfoIcon from '@material-ui/icons/Info';
import VerifiedUserIcon from '@material-ui/icons/VerifiedUser';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import GavelIcon from '@material-ui/icons/Gavel';
import CancelIcon from '@material-ui/icons/Cancel';



import EmpolymentTypes from '../../server/types/EmploymentTypes'
import IdType from '../../server/types/IdType'
import e from 'express'



const steps = ['Info', 'KYC', 'UNDERWRITING', 'DECISION']

const stageToStepIndex = (stage: string) => {
  switch (stage) {
    case 'INFO': return 0
    case 'KYC': return 1
    case 'UNDERWRITING': return 2
    case 'DECISION': return 3
    default: return 0
  }
}

interface Props {
  applicationNumber: string
  onMenuSelect: (viewName: string) => void
}

const ApplicationDetailandStepper: React.FC<Props> = ({
  applicationNumber,
  onMenuSelect
}) => {

  const [snackbarOpen, setSnackbarOpen] = useState(false)
  const [snackbarMessage, setSnackbarMessage] = useState('')
  const [uiLoading, setUiLoading] = useState(false)


  const [application, setApplication] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const [infoForm, setInfoForm] = useState({
    dob: '',
    panNumber: '',
    employmentType: '',
    monthlyIncome: ''
  })

  const [kycForm, setKycForm] = useState({
    idType: '',
    idNumber: '',
    address: ''
  })

  const [underwritingForm, setUnderwritingForm] = useState({
    income: '',
    expenses: '',
    creditScore: ''
  })

  /* ==============================
     CENTRAL ERROR HANDLER
  ============================== */

  const handleApiError = (err: any) => {
    const apiError = err.response?.data?.error

    if (!apiError) {
      setMessage("Unexpected server error")
      return
    }

    switch (apiError.code) {
      case "VALIDATION_ERROR":
        setMessage(`Validation Error: ${apiError.message}`)
        break
      case "STAGE_MISMATCH":
        setMessage("Action not allowed at current stage.")
        break
      case "NOT_FOUND":
        setMessage("Application not found.")
        break
      case "INVALID_STATE":
        setMessage("This action has already been processed.")
        break
      case "SERVER_ERROR":
        if (err.response?.status === 500) {
          onMenuSelect('SERVER_FALLBACK')
          return
        }

      default:
        setMessage(apiError.message || "Something went wrong")
    }
  }

  /* ==============================
     LOAD APPLICATION
  ============================== */

  useEffect(() => {
    const loadApplication = async () => {
      try {
        const res = await axios.get(`/api/application/${applicationNumber}`)

        if (!res.data.success) {
          setMessage(res.data.error?.message || "Failed to load")
          return
        }

        setApplication(res.data.data)

      } catch (err) {
        handleApiError(err)
      }
    }

    loadApplication()
  }, [applicationNumber])

  /* ==============================
     INFO SUBMIT
  ============================== */

  const handleInfoSubmit = async () => {

    if (!infoForm.dob) return setMessage("Date of birth required")
    if (!infoForm.panNumber) return setMessage("PAN required")
    if (!infoForm.employmentType) return setMessage("Employment type required")
    if (!infoForm.monthlyIncome || Number(infoForm.monthlyIncome) <= 0)
      return setMessage("Monthly income must be greater than 0")

    try {
      setLoading(true)
      setMessage(null)

      const res = await axios.put(
        `/api/application/${applicationNumber}/info`,
        {
          dob: infoForm.dob,
          panNumber: infoForm.panNumber,
          employmentType: infoForm.employmentType,
          monthlyIncome: Number(infoForm.monthlyIncome)
        }
      )

      if (!res.data.success) {
        setMessage(res.data.error?.message || "Submission failed")
        return
      }

      setApplication(res.data.data)
      setMessage(res.data.message)

    } catch (err) {
      handleApiError(err)
    } finally {
      setLoading(false)
    }
  }

  /* ==============================
     KYC SUBMIT
  ============================== */

  const handleSubmitKyc = async () => {

    if (!kycForm.idType) return setMessage("ID Type required")
    if (!kycForm.idNumber) return setMessage("ID Number required")
    if (!kycForm.address) return setMessage("Address required")

    try {
      setLoading(true)
      setMessage(null)

      const res = await axios.put(
        `/api/application/${application.applicationNumber}/kyc/submit`,
        kycForm
      )

      if (!res.data.success) {
        setMessage(res.data.error?.message || "KYC failed")
        return
      }

      setApplication(res.data.data)
      setMessage(res.data.message)

    } catch (err) {
      handleApiError(err)
    } finally {
      setLoading(false)
    }
  }

  /* ==============================
     UNDERWRITING
  ============================== */

  const handleStartUnderwriting = async () => {

    if (!underwritingForm.income || Number(underwritingForm.income) <= 0)
      return setMessage("Income must be greater than 0")

    if (!underwritingForm.expenses || Number(underwritingForm.expenses) < 0)
      return setMessage("Expenses cannot be negative")

    if (!underwritingForm.creditScore || Number(underwritingForm.creditScore) < 300)
      return setMessage("Invalid credit score")

    try {
      setLoading(true)
      setMessage(null)

      const res = await axios.put(
        `/api/application/${application.applicationNumber}/underwriting/start`,
        {
          income: Number(underwritingForm.income),
          expenses: Number(underwritingForm.expenses),
          creditScore: Number(underwritingForm.creditScore)
        }
      )

      if (!res.data.success) {
        setMessage(res.data.error?.message || "Underwriting failed")
        return
      }

      setApplication(res.data.data)
      setMessage(res.data.message)

    } catch (err) {
      handleApiError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleStepClick = (index: number) => {

    if (index > activeStep) {
      // Future step clicked → block
      setUiLoading(true)

      setTimeout(() => {
        setUiLoading(false)
        setSnackbarMessage("Stage mismatch: You cannot jump to future stages.")
        setSnackbarOpen(true)
      }, 800)

      return
    }

    // Allow backward navigation if needed
  }


  /* ==============================
     RENDER
  ============================== */

  if (!application) {
    return (
      <div
        style={{
          height: '70vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',   // 🔝 top
          alignItems: 'center',           // ↔️ horizontal center
          paddingTop: 40                  // little spacing from top
        }}
      >
        <CircularProgress size={18} />
        <Typography style={{ marginTop: 16 }}>
          Processing request...
        </Typography>
      </div>
    )
  }


  const activeStep = stageToStepIndex(application.currentStage)
  const DataRow = ({ label, value }: { label: string; value: any }) => (
    <Grid item xs={12} sm={6} style={{ marginBottom: 8 }}>
      <Typography variant="caption" color="textSecondary">
        {label}
      </Typography>
      <Typography variant="body1">
        {value || 'N/A'}
      </Typography>
    </Grid>
  )

  return (

    <div style={{ paddingBottom: 40, position: 'relative' }}>
      {loading && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(255,255,255,0.7)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <CircularProgress size={36} />
          <Typography style={{ marginTop: 16 }}>
            Processing request...
          </Typography>
        </div>
      )}

      <Grid container alignItems="center">
        <Grid item>
          <Button
            variant="outlined"
            onClick={() => onMenuSelect('VIEW_APP')}
          >
            Back
          </Button>
        </Grid>

        <Grid item xs />

        <Grid item>
          <Button
            variant="outlined"
            onClick={() => onMenuSelect('AUDIT_TRAIL')}
          >
            Audit Trail
          </Button>
        </Grid>
      </Grid>



      {message && (
        <Typography
          style={{
            marginTop: 16,
            color: message.toLowerCase().includes("error") ? "red" : "green"
          }}
        >
          {message}
        </Typography>
      )}

      <Card style={{ marginTop: 24 }}>
        <CardContent>
          <Typography variant="title">
            Application #{application.applicationNumber}
          </Typography>

          <Chip
            label={`Stage: ${application.currentStage}`}
            color="primary"
            style={{ marginTop: 8 }}
          />

          <Chip
            label={`Status: ${application.currentStatus}`}
            color="secondary"
            style={{ marginLeft: 8, marginTop: 8 }}
          />
        </CardContent>
      </Card>

      <Paper style={{ marginTop: 24, padding: 16 }}>
        <Stepper activeStep={activeStep}>
          {steps.map((step, index) => (
            <Step key={step}>
              <StepLabel
                onClick={() => handleStepClick(index)}
                style={{
                  cursor: 'pointer',
                  opacity: index > activeStep ? 0.5 : 1
                }}
              >
                {step}
              </StepLabel>
            </Step>
          ))}
        </Stepper>

        {uiLoading && (
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <CircularProgress size={24} />
          </div>
        )}
      </Paper>


      <Paper style={{ marginTop: 24, padding: 24 }}>
        <Typography
          variant="headline"
          gutterBottom
          style={{ display: 'flex', alignItems: 'center' }}
        >
          <PersonIcon style={{ marginRight: 8 }} />
          Applicant Information
        </Typography>


        <Divider style={{ marginBottom: 20 }} />

        <Grid container spacing={8}>
          <DataRow label="Full Name" value={application.applicantName} />
          <DataRow label="Email Address" value={application.applicantEmail} />
          <DataRow label="Phone Number" value={application.applicantPhone} />
          <DataRow label="Application Type" value={application.applicationType} />
          <DataRow label="Requested Amount" value={`${application.currency} ${application.amount} `} />
          <DataRow label="Purpose" value={application.purpose} />
        </Grid>
      </Paper>

      {/* ================= INFO STAGE ================= */}

      {application.currentStage === 'INFO' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography
            variant="headline"
            style={{ display: 'flex', alignItems: 'center' }}
          >
            <InfoIcon style={{ marginRight: 8, color: '#2196f3' }} />
            Info
          </Typography>


          <TextField
            label="Date of Birth"
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            onChange={(e) => {
              setInfoForm(Object.assign({}, infoForm, {
                dob: e.target.value
              }));
            }}
          />


          <TextField
            label="PAN"
            fullWidth
            onChange={e => setInfoForm(Object.assign({}, infoForm, {
              panNumber: e.target.value
            }))}

          />

          <FormControl fullWidth>
            <InputLabel>Employment Type</InputLabel>
            <Select
              value={infoForm.employmentType}
              onChange={e => setInfoForm(Object.assign({}, infoForm, { employmentType: e.target.value }))}
            >
              <MenuItem value={EmpolymentTypes.SALARIED}>Salaried</MenuItem>
              <MenuItem value={EmpolymentTypes.SELF_EMPLOYED}>Self Employed</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Monthly Income"
            type="number"
            fullWidth={true}
            onChange={e => setInfoForm(Object.assign({}, infoForm, {
              monthlyIncome: e.target.value
            }))}
          />

          <Button
            variant="contained"
            color="primary"
            style={{ marginTop: 16 }}
            onClick={handleInfoSubmit}
            disabled={loading}
          >
            Submit Info
          </Button>

        </Paper>
      )}

      {/* show info */}
      {application.info && application.currentStage !== 'INFO' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography
            variant="headline"
            gutterBottom
            style={{ display: 'flex', alignItems: 'center' }}
          >
            <InfoIcon style={{ marginRight: 8 }} />
            Info Details
          </Typography>

          <Divider style={{ marginBottom: 20 }} />
          <Grid container spacing={8}>

            <DataRow
              label="Date of Birth"
              value={
                application.info.dob
                  ? new Date(application.info.dob).toLocaleDateString()
                  : 'N/A'
              }
            />

            <DataRow
              label="PAN Number"
              value={application.info.panNumber}
            />

            <DataRow
              label="Employment Type"
              value={application.info.employmentType}
            />

            <DataRow
              label="Monthly Income"
              value={application.info.monthlyIncome}
            />

          </Grid>
        </Paper>
      )}

      {/* ================= KYC ================= */}

      {application.currentStage === 'KYC' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography
            variant="headline"
            style={{ display: 'flex', alignItems: 'center' }}
          >
            <VerifiedUserIcon style={{ marginRight: 8, color: '#ff9800' }} />
            KYC
          </Typography>


          <FormControl fullWidth>
            <InputLabel>ID Type</InputLabel>
            <Select
              value={kycForm.idType}
              onChange={e =>
                setKycForm(
                  Object.assign({}, kycForm, {
                    idType: e.target.value as IdType
                  })
                )
              }

            >
              <MenuItem value={IdType.AADHAR}>Aadhar</MenuItem>
              <MenuItem value={IdType.PAN}>PAN</MenuItem>
              <MenuItem value={IdType.PASSPORT}>Passport</MenuItem>
            </Select>
          </FormControl>


          <TextField
            label="ID Number"
            fullWidth
            onChange={e => setKycForm(Object.assign({}, kycForm, { idNumber: e.target.value }))}
          />

          <TextField
            label="Address"
            fullWidth={true}
            onChange={e => setKycForm(Object.assign({}, kycForm, {
              address: e.target.value
            }))}
          />

          <Button
            variant="contained"
            color="primary"
            style={{ marginTop: 16 }}
            onClick={handleSubmitKyc}
            disabled={loading}
          >
            Submit KYC
          </Button>

        </Paper>
      )}


      {/*show kyc */}

      {application.kyc && application.currentStage !== 'KYC' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography
            variant="headline"
            gutterBottom
            style={{ display: 'flex', alignItems: 'center' }}
          >
            <VerifiedUserIcon style={{ marginRight: 8 }} />
            KYC Details
          </Typography>




          <Divider style={{ marginBottom: 20 }} />

          <Grid container spacing={8}>

            <DataRow
              label="ID Type"
              value={application.kyc.idType}
            />

            <DataRow
              label="ID Number"
              value={application.kyc.idNumber}
            />

            <DataRow
              label="Address"
              value={application.kyc.address}
            />

            <DataRow
              label="KYC Status"
              value={application.kyc.status}
            />

            {application.kyc.reviewReason && (
              <DataRow
                label="Review Reason"
                value={application.kyc.reviewReason}
              />
            )}

          </Grid>

        </Paper>
      )}

      {application.kyc && application.kyc.status === 'FAILED' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography
            variant="headline"
            gutterBottom
            style={{ display: 'flex', alignItems: 'center', color: '#d32f2f' }}
          >
            <CancelIcon style={{ marginRight: 8 }} />
            KYC Rejected
          </Typography>


          <Divider style={{ marginBottom: 20 }} />

          <Grid container spacing={8}>

            <DataRow
              label="ID Type"
              value={application.kyc.idType}
            />

            <DataRow
              label="ID Number"
              value={application.kyc.idNumber}
            />

            <DataRow
              label="Address"
              value={application.kyc.address}
            />

            <DataRow
              label="KYC Status"
              value="FAILED"
            />

            <DataRow
              label="Rejection Reason"
              value={application.kyc.reviewReason || 'Not Provided'}
            />

            {application.kyc.reviewedAt && (
              <DataRow
                label="Reviewed At"
                value={new Date(application.kyc.reviewedAt).toLocaleString()}
              />
            )}

          </Grid>

        </Paper>
      )}

      {/* ================= UNDERWRITING ================= */}

      {application.currentStage === 'UNDERWRITING' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography
            variant="headline"
            style={{ display: 'flex', alignItems: 'center' }}
          >
            <GavelIcon style={{ marginRight: 8, color: '#9c27b0' }} />
            Underwriting
          </Typography>


          <TextField
            label="Income"
            type="number"
            fullWidth={true}
            onChange={e => setUnderwritingForm(Object.assign({}, underwritingForm, {
              income: e.target.value
            }))}
          />

          <TextField
            label="Expenses"
            type="number"
            fullWidth={true}
            onChange={e => setUnderwritingForm(Object.assign({}, underwritingForm, {
              expenses: e.target.value
            }))}
          />

          <TextField
            label="Credit Score"
            type="number"
            fullWidth={true}
            onChange={e => setUnderwritingForm(Object.assign({}, underwritingForm, { creditScore: e.target.value }))}
          />

          <Button
            variant="contained"
            color="primary"
            style={{ marginTop: 16 }}
            onClick={handleStartUnderwriting}
            disabled={loading}
          >
            Start Underwriting
          </Button>

        </Paper>
      )}

      {/*show underwriting */}
      {application.underwriting &&
        application.currentStage !== 'UNDERWRITING' &&
        application.underwriting.status !== 'REJECTED' && (

          <Paper style={{ marginTop: 24, padding: 24 }}>

            <Typography
              variant="headline"
              gutterBottom
              style={{ display: 'flex', alignItems: 'center' }}
            >
              <GavelIcon style={{ marginRight: 8, color: '#9c27b0' }} />
              Underwriting Details
            </Typography>


            <Divider style={{ marginBottom: 20 }} />

            <Grid container spacing={8}>

              <DataRow
                label="Monthly Income"
                value={application.underwriting.income}
              />

              <DataRow
                label="Monthly Expenses"
                value={application.underwriting.expenses}
              />

              <DataRow
                label="Credit Score"
                value={application.underwriting.creditScore}
              />

              <DataRow
                label="Status"
                value={application.underwriting.status}
              />

            </Grid>

          </Paper>
        )}
      {application.underwriting &&
        application.underwriting.status === 'REJECTED' && (

          <Paper style={{ marginTop: 24, padding: 24 }}>

            <Typography
              variant="headline"
              gutterBottom
              style={{ display: 'flex', alignItems: 'center', color: 'red' }}
            >
              <CancelIcon style={{ marginRight: 8 }} />
              Underwriting Rejected
            </Typography>


            <Divider style={{ marginBottom: 20 }} />

            <Grid container spacing={8}>

              <DataRow label="Monthly Income" value={application.underwriting.income} />
              <DataRow label="Monthly Expenses" value={application.underwriting.expenses} />
              <DataRow label="Credit Score" value={application.underwriting.creditScore} />
              <DataRow label="Underwriting Status" value="REJECTED" />
              <DataRow
                label="Rejection Reason"
                value={application.underwriting.reviewReason || 'Not Provided'}
              />

              {application.underwriting.reviewedAt && (
                <DataRow
                  label="Reviewed At"
                  value={new Date(application.underwriting.reviewedAt).toLocaleString()}
                />
              )}

            </Grid>

          </Paper>
        )}
      {/*show final decision*/}

      {application.currentStage === 'COMPLETED' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>
          <Typography
            variant="headline"
            style={{ display: 'flex', alignItems: 'center' }}
          >
            {application.currentStatus === 'APPLICATION_REJECTED' ? (
              <CancelIcon style={{ marginRight: 8, color: '#d32f2f' }} />
            ) : (
              <CheckCircleIcon style={{ marginRight: 8, color: 'green' }} />
            )}
            Final Decision
          </Typography>



          <Divider style={{ marginBottom: 20 }} />

          <Typography>
            Status: {application.currentStatus}
          </Typography>

          {application.decision?.reason && (
            <Typography>
              Reason: {application.decision.reason}
            </Typography>
          )}
        </Paper>
      )}

      <Snackbar
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        message={
          <Typography style={{ color: 'white' }}>
            {snackbarMessage}
          </Typography>
        }
      />

    </div>
  )
}

export default ApplicationDetailandStepper