import React from 'react'
import {
  Paper,
  Typography,
  Button,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Grid,
  Divider,
  CircularProgress,
  Tabs,
  Tab,
  Snackbar,
} from '@material-ui/core'

import LockIcon from '@material-ui/icons/Lock'
import CheckCircleIcon from '@material-ui/icons/CheckCircle'

import FallbackError from '../FallbackError'


interface State {
  app: any
  loading: boolean
  activeTab: number
  stepError: string
  error: boolean
}

const steps = ['Info', 'KYC', 'Underwriting', 'Decision']

const stageIndexMap: { [key: string]: number } = {
  INFO: 0,
  KYC: 1,
  UNDERWRITING: 2,
  DECISION: 3
}

class ApplicationDetail extends React.Component<any, State> {
  state: State = {
    app: null,
    loading: true,
    activeTab: 0,
    stepError: '',
    error: false
  }

  async componentDidMount() {
    const params = new URLSearchParams(window.location.search)
    const id = params.get('id')

    if (!id) {
      this.setState({ loading: false })
      return
    }

    try {
      const res = await fetch(`/api/applications/${id}`)
      if (!res.ok) {
        this.setState({ loading: false, app: null, error: true })
        return
      }

      const data = await res.json()
      this.setState({ app: data, loading: false })
    } catch (err) {
      this.setState({ loading: false, app: null, error: true })
    }
  }

  goBack = () => {
    window.location.href = '/applications'
  }

  handleContinue = () => {
    const { app } = this.state
    const stage = app && (app.stage || app.currentStage)
    if (!stage) return

    const id = app._id || app.id

    if (stage === 'INFO')
      window.location.href = `/application/info?id=${id}`

    if (stage === 'KYC')
      window.location.href = `/application/kyc?id=${id}`

    if (stage === 'UNDERWRITING')
      window.location.href = `/application/underwriting?id=${id}`

    if (stage === 'DECISION')
      window.location.href = `/application/decision?id=${id}`
  }

handleStepClick = async (index: number) => {
  const { app } = this.state
  const id = app._id || app.id

  const stageRoutes = [
    'info',
    'kyc',
    'underwriting',
    'decision'
  ]

  const targetRoute = stageRoutes[index]

  try {
    const res = await fetch(`/api/applications/${id}`)
    const updatedApp = await res.json()

    const currentStage = updatedApp.stage
    const currentIndex = stageIndexMap[currentStage]

    // 🚫 Block everything except current stage
    if (index !== currentIndex) {
      this.setState({
        stepError: `Cannot access ${targetRoute.toUpperCase()} at stage ${currentStage}`
      })
      return
    }

    // ✅ Allow only exact stage match
    window.location.href = `/application/${targetRoute}?id=${id}`

  } catch (err) {
    this.setState({ stepError: 'Server error' })
  }
}


  render() {
    
if (this.state.error) {
  return <FallbackError />
}
    const { app, loading } = this.state

    if (loading) {
      return (
        <div style={{ textAlign: 'center', padding: 50 }}>
          <CircularProgress />
        </div>
      )
    }

    if (!app) {
      return (
        <div style={{ padding: 32 }}>
          <Paper style={{ padding: 24 }}>
            <Typography variant="title">
              No application found
            </Typography>
          </Paper>
        </div>
      )
    }

    const stage = app.stage || app.currentStage
    const activeStep =
      stageIndexMap[stage] !== undefined
        ? stageIndexMap[stage]
        : 0

    const info = app.info
    const kyc = app.kyc
    const underwriting = app.underwriting
    const decision = app.decision

    const hasInfo =
      info &&
      (info.address || info.dob || info.idType || info.idNumber)

    const hasKyc =
      kyc &&
      (kyc.idType || kyc.idNumber || kyc.address || kyc.status)

    const hasUnderwriting =
      underwriting &&
      (underwriting.income ||
        underwriting.expenses ||
        underwriting.creditScore ||
        underwriting.status)

    // ================= COLOR HELPERS =================

    const getStatusColor = (status: string) => {
      if (!status) return '#9e9e9e'

      if (status === 'REJECTED' || status === 'FAILED')
        return '#f44336'

      if (status === 'APPROVED' || status === 'VERIFIED' || status === 'COMPLETED')
        return '#4caf50'

      if (status === 'SUBMITTED' || status === 'IN_PROGRESS')
        return '#ff9800'

      return '#9e9e9e'
    }

    const getStageColor = (stage: string) => {
      if (!stage) return '#9e9e9e'

      if (stage === 'DECISION')
        return '#3f51b5'

      if (stage === 'UNDERWRITING')
        return '#673ab7'

      if (stage === 'KYC')
        return '#009688'

      if (stage === 'INFO')
        return '#2196f3'

      return '#9e9e9e'
    }

    return (
  <div style={{ padding: 5, background: '#f4f6f8', minHeight: '30vh' }}>

    {/* ================= TABS HEADER ================= */}
    <Paper style={{ marginBottom: 24 }}>
      <Tabs
        value={this.state.activeTab}
        indicatorColor="primary"
        textColor="primary"
        onChange={(_, value) => this.setState({ activeTab: value })}
      >
        <Tab label="Details" />
        <Tab label="Audit Timeline" />
      </Tabs>
    </Paper>

    {/* ================= DETAILS TAB ================= */}
    {this.state.activeTab === 0 && (
      <>
        {/* ================= PROGRESS ================= */}
        <Paper style={{ padding: 24, marginBottom: 24 }}>
          <Typography variant="title" style={{ fontWeight: 600, marginBottom: 20 }}>
            Application Progress
          </Typography>

          <Stepper activeStep={activeStep} alternativeLabel>
  {steps.map((step, index) => {
    const isFuture = index > activeStep
    const isCompleted = index < activeStep
    const isActive = index === activeStep

    return (
      <Step key={step} completed={isCompleted}>
        <StepLabel
          icon={
            isFuture ? (
              <LockIcon style={{ color: '#bdbdbd' }} />
            ) : isCompleted ? (
              <CheckCircleIcon style={{ color: '#4caf50' }} />
            ) : isActive ? (
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  backgroundColor: '#3f51b5',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 600,
                  boxShadow: '0 0 0 4px rgba(63,81,181,0.2)',
                  transition: 'all 0.3s ease'
                }}
              >
                {index + 1}
              </div>
            ) : undefined
          }
          style={{
            cursor: 'pointer',
            opacity: isFuture ? 0.6 : 1
          }}
          onClick={() => this.handleStepClick(index)}
        >
          <span
            style={{
              fontWeight: isActive ? 600 : 400,
              color: isActive ? '#3f51b5' : 'inherit'
            }}
          >
            {step}
          </span>
        </StepLabel>
      </Step>
    )
  })}
</Stepper>

        </Paper>

        {/* ================= APPLICATION DETAILS ================= */}
        <Paper style={{ padding: 24, marginBottom: 24 }}>
          <Typography variant="title" style={{ fontWeight: 600, marginBottom: 16 }}>
            Application Details
          </Typography>

          <div style={{ marginBottom: 20 }}>
            <Chip
              label={`Stage: ${stage}`}
              style={{
                marginRight: 12,
                backgroundColor: getStageColor(stage),
                color: '#fff'
              }}
            />
            <Chip
              label={`Status: ${app.currentStatus || app.status}`}
              style={{
                backgroundColor: getStatusColor(app.currentStatus || app.status),
                color: '#fff'
              }}
            />
          </div>

          <Divider style={{ marginBottom: 20 }} />

          <Grid container spacing={8}>
            {app._id || app.id ? (
              <Grid item xs={12} md={6}>
                <Typography><strong>Application ID:</strong></Typography>
                <Typography color="textSecondary">{app._id || app.id}</Typography>
              </Grid>
            ) : null}

            {app.applicantName && (
              <Grid item xs={12} md={6}>
                <Typography><strong>Applicant Name:</strong></Typography>
                <Typography color="textSecondary">{app.applicantName}</Typography>
              </Grid>
            )}

            {app.email && (
              <Grid item xs={12} md={6}>
                <Typography><strong>Email:</strong></Typography>
                <Typography color="textSecondary">{app.email}</Typography>
              </Grid>
            )}

            {app.mobile && (
              <Grid item xs={12} md={6}>
                <Typography><strong>Mobile:</strong></Typography>
                <Typography color="textSecondary">{app.mobile}</Typography>
              </Grid>
            )}

            {app.loanAmount && (
              <Grid item xs={12} md={6}>
                <Typography><strong>Loan Amount:</strong></Typography>
                <Typography color="primary" style={{ fontWeight: 600 }}>
                  ₹ {app.loanAmount}
                </Typography>
              </Grid>
            )}

            {app.annualIncome && (
              <Grid item xs={12} md={6}>
                <Typography><strong>Annual Income:</strong></Typography>
                <Typography color="textSecondary">
                  ₹ {app.annualIncome}
                </Typography>
              </Grid>
            )}
          </Grid>
        </Paper>

        {/* ================= INFO DETAILS ================= */}
        {hasInfo && (
          <Paper style={{ padding: 24, marginBottom: 24 }}>
            <Typography variant="title" style={{ fontWeight: 600, marginBottom: 16 }}>
              Info Details
            </Typography>
            <Divider style={{ marginBottom: 20 }} />
            <Grid container spacing={8}>
              {info.address && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Address:</strong></Typography>
                  <Typography color="textSecondary">{info.address}</Typography>
                </Grid>
              )}
              {info.dob && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Date of Birth:</strong></Typography>
                  <Typography color="textSecondary">
                    {new Date(info.dob).toLocaleDateString()}
                  </Typography>
                </Grid>
              )}
              {info.idType && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>ID Type:</strong></Typography>
                  <Typography color="textSecondary">{info.idType}</Typography>
                </Grid>
              )}
              {info.idNumber && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>ID Number:</strong></Typography>
                  <Typography color="textSecondary">{info.idNumber}</Typography>
                </Grid>
              )}
            </Grid>
          </Paper>
        )}

        {/* ================= KYC DETAILS ================= */}
        {hasKyc && (
          <Paper style={{ padding: 24, marginBottom: 24 }}>
            <Typography variant="title" style={{ fontWeight: 600, marginBottom: 16 }}>
              KYC Details
            </Typography>
            <Divider style={{ marginBottom: 20 }} />
            <Grid container spacing={8}>
              {kyc.idType && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>ID Type:</strong></Typography>
                  <Typography color="textSecondary">{kyc.idType}</Typography>
                </Grid>
              )}
              {kyc.idNumber && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>ID Number:</strong></Typography>
                  <Typography color="textSecondary">{kyc.idNumber}</Typography>
                </Grid>
              )}
              {kyc.address && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Address:</strong></Typography>
                  <Typography color="textSecondary">{kyc.address}</Typography>
                </Grid>
              )}
              {kyc.status && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Status:</strong></Typography>
                  <Chip
                    label={kyc.status}
                    style={{
                      backgroundColor: getStatusColor(kyc.status),
                      color: '#fff'
                    }}
                  />
                </Grid>
              )}
            </Grid>
          </Paper>
        )}

        {/* ================= UNDERWRITING DETAILS ================= */}
        {hasUnderwriting && (
          <Paper style={{ padding: 24, marginBottom: 24 }}>
            <Typography variant="title" style={{ fontWeight: 600, marginBottom: 16 }}>
              Underwriting Details
            </Typography>
            <Divider style={{ marginBottom: 20 }} />
            <Grid container spacing={8}>
              {underwriting.income && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Monthly Income:</strong></Typography>
                  <Typography color="textSecondary">
                    ₹ {underwriting.income}
                  </Typography>
                </Grid>
              )}
              {underwriting.expenses && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Monthly Expenses:</strong></Typography>
                  <Typography color="textSecondary">
                    ₹ {underwriting.expenses}
                  </Typography>
                </Grid>
              )}
              {underwriting.creditScore && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Credit Score:</strong></Typography>
                  <Typography color="textSecondary">
                    {underwriting.creditScore}
                  </Typography>
                </Grid>
              )}
              {underwriting.status && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Status:</strong></Typography>
                  <Chip
                    label={underwriting.status}
                    style={{
                      backgroundColor: getStatusColor(underwriting.status),
                      color: '#fff'
                    }}
                  />
                </Grid>
              )}
            </Grid>
          </Paper>
        )}

        {/* ================= DECISION DETAILS ================= */}
        {decision && (
          <Paper style={{ padding: 24, marginBottom: 24 }}>
            <Typography variant="title" style={{ fontWeight: 600, marginBottom: 16 }}>
              Decision Details
            </Typography>

            <Divider style={{ marginBottom: 20 }} />

            <Grid container spacing={8}>
              {decision.status && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Status:</strong></Typography>
                  <Chip
                    label={decision.status}
                    style={{
                      marginTop: 4,
                      backgroundColor: getStatusColor(decision.status),
                      color: '#fff'
                    }}
                  />
                </Grid>
              )}

              {decision.reason && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Reason:</strong></Typography>
                  <Typography color="textSecondary">
                    {decision.reason}
                  </Typography>
                </Grid>
              )}

              {decision.decidedAt && (
                <Grid item xs={12} md={6}>
                  <Typography><strong>Decided At:</strong></Typography>
                  <Typography color="textSecondary">
                    {new Date(decision.decidedAt).toLocaleString()}
                  </Typography>
                </Grid>
              )}
            </Grid>
          </Paper>
        )}

        {/* ================= ACTION BUTTONS ================= */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 20
          }}
        >
          <Button
            variant="outlined"
            color="primary"
            onClick={this.goBack}
          >
            ← Back
          </Button>

          <Button
            variant="contained"
            color="primary"
            onClick={this.handleContinue}
          >
            Continue →
          </Button>
        </div>
      </>
    )}

   {/* ================= AUDIT TAB ================= */}
{this.state.activeTab === 1 && (
  <Paper
    style={{
      padding: 32,
      borderRadius: 8,
      background: '#f9fafc'
    }}
  >
    <Typography
      variant="title"
      style={{ fontWeight: 600, marginBottom: 30 }}
    >
      Audit Timeline
    </Typography>

    {!app.audit || app.audit.length === 0 ? (
      <Typography color="textSecondary">
        No audit records available
      </Typography>
    ) : (
      <div
        style={{
          maxHeight: 500,
          overflowY: 'auto',
          paddingRight: 10
        }}
      >
        {app.audit.slice().reverse().map((item: any, index: number) => {

          /* 🎨 COLOR + ICON LOGIC */
          let color = '#9e9e9e'
          let bg = '#eceff1'
          let icon = '📝'

          if (
            item.action.includes('APPROVED') ||
            item.action.includes('VERIFIED') ||
            item.action.includes('COMPLETED')
          ) {
            color = '#2e7d32'
            bg = '#e8f5e9'
            icon = '✔'
          } else if (
            item.action.includes('REJECTED') ||
            item.action.includes('FAILED')
          ) {
            color = '#c62828'
            bg = '#ffebee'
            icon = '✖'
          } else if (item.action.includes('SUBMITTED')) {
            color = '#ef6c00'
            bg = '#fff3e0'
            icon = '⏳'
          }

          return (
            <Paper
              key={index}
              elevation={1}
              style={{
                marginBottom: 20,
                padding: 22,
                borderRadius: 10,
                background: '#fff',
                borderLeft: `6px solid ${color}`,
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e: any) =>
                (e.currentTarget.style.boxShadow =
                  '0 10px 25px rgba(0,0,0,0.15)')
              }
              onMouseLeave={(e: any) =>
                (e.currentTarget.style.boxShadow =
                  '0 2px 6px rgba(0,0,0,0.1)')
              }
            >
              <Grid container spacing={16} alignItems="center">

                {/* Icon Circle */}
                <Grid item>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      background: bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 20,
                      fontWeight: 600,
                      color: color
                    }}
                  >
                    {icon}
                  </div>
                </Grid>

                {/* Main Content */}
                <Grid item xs>

                  {/* Action */}
                  <Typography
                    style={{
                      fontWeight: 600,
                      fontSize: 16,
                      marginBottom: 6
                    }}
                  >
                    {item.action}
                  </Typography>

                  {/* Stage Transition */}
                  <div style={{ marginBottom: 8 }}>
                    <Chip
                      label={item.oldStage || '-'}
                      style={{
                        background: '#e3f2fd',
                        marginRight: 8
                      }}
                      // size="small"
                    />

                    <span style={{ marginRight: 8 }}>→</span>

                    <Chip
                      label={item.newStage || '-'}
                      style={{
                        background: '#ede7f6'
                      }}
                      // size="small"
                    />
                  </div>

                  {/* Meta Info */}
                  <Typography
                    variant="caption"
                    color="textSecondary"
                  >
                    By <strong>{item.actor}</strong> •{' '}
                    {new Date(item.timestamp).toLocaleString()}
                  </Typography>

                </Grid>

              </Grid>
            </Paper>
          )
        })}
      </div>
    )}
  </Paper>
)}

<Snackbar
  open={!!this.state.stepError}
  autoHideDuration={3000}
  onClose={() => this.setState({ stepError: '' })}
>
  <Paper style={{
    padding: 12,
    background: '#f44336',
    color: '#fff'
  }}>
    {this.state.stepError}
  </Paper>
</Snackbar>


  </div>
)

  }
}

export default ApplicationDetail
