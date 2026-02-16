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
  TextField,
  RadioGroup,
  FormControlLabel,
  Radio,
  ExpansionPanel,
  ExpansionPanelDetails,
  ExpansionPanelSummary
} from '@material-ui/core'

import ExpandMoreIcon from '@material-ui/icons/ExpandMore'

import EmpolymentTypes from '../../server/types/EmploymentTypes'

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

const ApplicationDetailandStepper: React.FC<Props> = ({ onMenuSelect, applicationNumber }) => {

  const [application, setApplication] = useState<any>(null)

  console.log('Current application state', application)

  const [infoForm, setInfoForm] = useState<any>({
    dob: '',
    panNumber: '',
    employmentType: '',
    monthlyIncome: ''
  })

  const [kycForm, setKycForm] = useState<any>({
    idType: '',
    idNumber: '',
    address: ''
  })

  const [kycResult, setKycResult] = useState('VERIFIED')
  const [underwritingForm, setUnderwritingForm] = useState<any>({
    income: '',
    expenses: '',
    creditScore: ''
  })

  const [loading, setLoading] = useState(false)


  const [message, setMessage] = useState('')

  useEffect(() => {
    axios
      .get(`/api/application/${applicationNumber}`)
      .then(res => setApplication(res.data))
  }, [applicationNumber])

  const handleInfoSubmit = async () => {

    try {
      const res = await axios.put(
        `/api/application/${applicationNumber}/info`,
        {
          dob: infoForm.dob,
          panNumber: infoForm.panNumber,
          employmentType: infoForm.employmentType,
          monthlyIncome: Number(infoForm.monthlyIncome)
        }
      )

      setApplication(res.data)
      setMessage('Info submitted successfully')
      res.status === 200 && alert(res.data.message)

    } catch (err: any) {
      if (err.response && err.response.status === 400) {
        alert(`Validation error: ${err.response.data.message}`)
        return
      }

      if (err.response && err.response.status === 409) {
        alert(err.response.data.message)
        return
      }

      console.error('Create application failed', err)
      alert('Something went wrong. Please try again.')
    }
  }

  const handleSubmitKyc = async () => {

    try {
      const res = await axios.put(
        `/api/application/${application.applicationNumber}/kyc/submit`,
        kycForm
      )
      setApplication(res.data)
      setMessage('KYC submitted successfully')
      res.status === 200 && alert(res.data.message)

    } catch (err) {
      if (err.response && err.response.status === 400) {
        alert(`Validation error: ${err.response.data.message}`)
        return
      }

      if (err.response && err.response.status === 409) {
        alert(err.response.data.message)
        return
      }

      console.error('Create application failed', err)
      alert('Something went wrong. Please try again.')
    }
  }


  const handleStartUnderwriting = async () => {

    try {
      setLoading(true)

      const res = await axios.put(
        `/api/application/${application.applicationNumber}/underwriting/start`,
        {
          income: Number(underwritingForm.income),
          expenses: Number(underwritingForm.expenses),
          creditScore: Number(underwritingForm.creditScore)
        }
      )

      setApplication(res.data)
      alert(res.data.message)

    } catch (err: any) {

      if (err.response && err.response.status === 400) {
        alert(err.response.data.message)
        return
      }

      alert('Failed to start underwriting')

    } finally {
      setLoading(false)
    }
  }

  if (!application) {
    return <Typography>Loading application details...</Typography>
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
    <div style={{ paddingBottom: 40 }}>
      <Button
        variant="outlined"
        style={{ marginLeft: 16 }}
        onClick={function () {
          onMenuSelect('VIEW_APP')
        }}
      >
        Back
      </Button>
      <Card style={{ marginTop: 24 }}>
        <CardContent>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="title">
              Application #{application.applicationNumber}
            </Typography>
            <div>
              <Chip label={`Stage: ${application.currentStage}`} color="primary" />
              <Chip
                label={`Status: ${application.currentStatus}`}
                color="secondary"
                style={{ marginLeft: 8 }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Paper style={{ marginTop: 24, padding: 16 }}>
        <Stepper activeStep={activeStep}>
          {steps.map(step => (
            <Step key={step}>
              <StepLabel>{step}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      <Paper style={{ marginTop: 24, padding: 24 }}>
        <Typography variant="headline" gutterBottom>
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

        {application.currentStage === 'INFO' && (
          <div style={{ marginTop: 30 }}>

            <Divider style={{ marginBottom: 20 }} />

            <Typography variant="headline">
              Info
            </Typography>

            <Grid container spacing={8} style={{ marginTop: 10 }}>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="Date of Birth"
                  type="date"
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  onChange={function (e) {
                    setInfoForm(
                      Object.assign({}, infoForm, {
                        dob: e.target.value
                      })
                    )
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="PAN Number"
                  fullWidth
                  onChange={function (e) {
                    setInfoForm(
                      Object.assign({}, infoForm, {
                        panNumber: e.target.value
                      })
                    )
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Employment Type</InputLabel>
                  <Select
                    value={infoForm.employmentType}
                    onChange={function (e) {
                      setInfoForm(
                        Object.assign({}, infoForm, {
                          employmentType: e.target.value
                        })
                      )
                    }}
                  >
                    <MenuItem value={EmpolymentTypes.SALARIED}>Salaried</MenuItem>
                    <MenuItem value={EmpolymentTypes.SELF_EMPLOYED}>Self Employed</MenuItem>
                    <MenuItem value={EmpolymentTypes.BUSINESS_OWNER}>Business Owner</MenuItem>
                    <MenuItem value={EmpolymentTypes.FREELANCER}>Freelancer</MenuItem>
                    <MenuItem value={EmpolymentTypes.STUDENT}>Student</MenuItem>
                    <MenuItem value={EmpolymentTypes.RETIRED}>Retired</MenuItem>
                    <MenuItem value={EmpolymentTypes.UNEMPLOYED}>Unemployed</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="Monthly Income"
                  type="number"
                  fullWidth
                  onChange={function (e) {
                    setInfoForm(
                      Object.assign({}, infoForm, {
                        monthlyIncome: e.target.value
                      })
                    )
                  }}
                />
              </Grid>

            </Grid>

            {message && (
              <Typography
                style={{
                  marginTop: 16,
                  color: message.indexOf('successfully') !== -1 ? 'green' : 'red'
                }}
              >
                {message}
              </Typography>
            )}

            <Button
              variant="contained"
              color="primary"
              style={{ marginTop: 20 }}
              onClick={handleInfoSubmit}
            >
              Submit Info
            </Button>

          </div>
        )}

      </Paper>

      {application.info && application.currentStage !== 'INFO' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography variant="headline" gutterBottom>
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

      {application.currentStage === 'KYC' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>
          <Typography variant="headline" gutterBottom>
            KYC Information
          </Typography>

          <Divider style={{ marginBottom: 20 }} />

          <Grid container spacing={24}>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>ID Type</InputLabel>
                <Select
                  value={kycForm.idType}
                  onChange={function (e) {
                    setKycForm(
                      Object.assign({}, kycForm, {
                        idType: e.target.value
                      })
                    )
                  }}
                >
                  <MenuItem value="AADHAR">Aadhar</MenuItem>
                  <MenuItem value="PAN">PAN</MenuItem>
                  <MenuItem value="PASSPORT">Passport</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="ID Number"
                fullWidth
                onChange={function (e) {
                  setKycForm(
                    Object.assign({}, kycForm, {
                      idNumber: e.target.value
                    })
                  )
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Address"
                fullWidth
                multiline
                rows={3}
                onChange={function (e) {
                  setKycForm(
                    Object.assign({}, kycForm, {
                      address: e.target.value
                    })
                  )
                }}
              />
            </Grid>

          </Grid>

          <Button
            variant="contained"
            color="primary"
            style={{ marginTop: 20 }}
            onClick={handleSubmitKyc}
          >
            Submit KYC
          </Button>
        </Paper>
      )}

      {application.kyc && application.currentStage !== 'KYC' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>

          <Typography variant="headline" gutterBottom>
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

          <Typography variant="headline" gutterBottom>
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

      {/* // underwriting form Inputs */}
      {application.currentStage === 'UNDERWRITING' &&
        application.underwriting?.status !== 'APPROVED' && (

          <Paper style={{ marginTop: 24, padding: 24 }}>

            <Typography variant="headline" gutterBottom>
              Underwriting
            </Typography>

            <ExpansionPanel>

              <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Underwriting Inputs</Typography>
              </ExpansionPanelSummary>

              <ExpansionPanelDetails>

                <Grid container spacing={16}>

                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Monthly Income"
                      type="number"
                      fullWidth
                      value={underwritingForm.income}
                      onChange={function (e) {
                        setUnderwritingForm(
                          Object.assign({}, underwritingForm, {
                            income: e.target.value
                          })
                        )
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Monthly Expenses"
                      type="number"
                      fullWidth
                      value={underwritingForm.expenses}
                      onChange={function (e) {
                        setUnderwritingForm(
                          Object.assign({}, underwritingForm, {
                            expenses: e.target.value
                          })
                        )
                      }}

                    />
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Credit Score"
                      type="number"
                      fullWidth
                      value={underwritingForm.creditScore}
                      onChange={function (e) {
                        setUnderwritingForm(
                          Object.assign({}, underwritingForm, {
                            creditScore: e.target.value
                          })
                        )
                      }}

                    />
                  </Grid>

                </Grid>

              </ExpansionPanelDetails>

            </ExpansionPanel>

            <Button
              variant="contained"
              color="primary"
              style={{ marginTop: 20 }}
              onClick={handleStartUnderwriting}
              disabled={loading}
            >
              Start Underwriting
            </Button>

          </Paper>
        )}



      {application.underwriting &&
        application.currentStage !== 'UNDERWRITING' &&
        application.underwriting.status !== 'REJECTED' && (

          <Paper style={{ marginTop: 24, padding: 24 }}>

            <Typography variant="headline" gutterBottom>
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

            <Typography variant="headline" gutterBottom>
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

      {application.currentStage === 'COMPLETED' && (
        <Paper style={{ marginTop: 24, padding: 24 }}>
          <Typography variant="headline">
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



    </div>
  )
}

export default ApplicationDetailandStepper
