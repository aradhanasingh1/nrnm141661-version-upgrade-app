import React, { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Paper,
  Typography,
  Divider,
  Grid,
  Button,
  TextField,
  Chip
} from '@material-ui/core'

interface Props {
  applicationNumber: string
  onMenuSelect: (view: string) => void
}

const UnderwritingComplete: React.FC<Props> = ({
  applicationNumber,
  onMenuSelect
}) => {

  const [application, setApplication] = useState<any>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /* ==============================
     CENTRAL ERROR HANDLER
  ============================== */

  const handleApiError = (err: any) => {

    const apiError = err.response?.data?.error

    if (!apiError) {
      setError("Unexpected server error")
      return
    }

    switch (apiError.code) {
      case "VALIDATION_ERROR":
        setError(apiError.message)
        break
      case "STAGE_MISMATCH":
        setError("Invalid stage transition.")
        break
      case "NOT_FOUND":
        setError("Application not found.")
        break
      case "INVALID_STATE":
        setError("This underwriting has already been completed.")
        break
      case "SERVER_ERROR":
        onMenuSelect("SERVER_FALLBACK")
        break
      default:
        setError(apiError.message || "Something went wrong")
    }
  }

  /* ==============================
     FETCH APPLICATION
  ============================== */

  const fetchApplication = async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await axios.get(`/api/application/${applicationNumber}`)

      if (!res.data.success) {
        setError(res.data.error?.message || "Failed to load application")
        return
      }

      setApplication(res.data.data)

    } catch (err) {
      handleApiError(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApplication()
  }, [applicationNumber])

  /* ==============================
     COMPLETE UNDERWRITING
  ============================== */

  const handleDecision = async (decision: 'APPROVED' | 'REJECTED') => {

    if (decision === 'REJECTED' && !rejectReason.trim()) {
      setError("Reject reason is required")
      return
    }

    try {
      setLoading(true)
      setError(null)

      const res = await axios.put(
        `/api/application/${applicationNumber}/underwriting/complete`,
        {
          decision,
          reason: decision === 'REJECTED' ? rejectReason : undefined
        }
      )

      if (!res.data.success) {
        setError(res.data.error?.message || "Failed to complete underwriting")
        return
      }

      alert(res.data.message)

      onMenuSelect('UNDERWRITING_APPLICATIONS')

    } catch (err) {
      handleApiError(err)
    } finally {
      setLoading(false)
    }
  }

  /* ==============================
     RENDER
  ============================== */

  if (!application) {
    return <Typography>Loading Underwriting details...</Typography>
  }

  return (
    <Paper style={{ padding: 24, width: '100%' }}>

      <Typography variant="h6" gutterBottom>
        Underwriting Review - {application.applicationNumber}
      </Typography>

      <Divider style={{ marginBottom: 20 }} />

      <Grid container spacing={16}>

        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle1">
            Applicant Details
          </Typography>
          <Typography>Name: {application.applicantName}</Typography>
          <Typography>Email: {application.applicantEmail}</Typography>
          <Typography>Phone: {application.applicantPhone}</Typography>
        </Grid>

        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle1">
            Financial Details
          </Typography>

          <Typography>
            Income: {application.underwriting?.income}
          </Typography>

          <Typography>
            Expenses: {application.underwriting?.expenses}
          </Typography>

          <Typography>
            Credit Score: {application.underwriting?.creditScore}
          </Typography>

          <Typography>
            Risk Level: {application.underwriting?.riskLevel}
          </Typography>

          <Typography>
            DTI Ratio:{' '}
            {typeof application.underwriting?.debtToIncomeRatio === 'number'
              ? `${(application.underwriting.debtToIncomeRatio * 100).toFixed(0)}%`
              : 'N/A'}
          </Typography>

          <Chip
            label={`Status: ${application.underwriting?.status}`}
            color="primary"
            style={{ marginTop: 10 }}
          />
        </Grid>

      </Grid>

      <Divider style={{ margin: '20px 0' }} />

      <TextField
        label="Reject Reason (required if rejecting)"
        fullWidth
        multiline
        rows={3}
        value={rejectReason}
        onChange={(e) => setRejectReason(e.target.value)}
        disabled={loading}
        style={{ marginBottom: 20 }}
      />

      <Button
        variant="contained"
        color="primary"
        disabled={loading}
        style={{ marginRight: 16 }}
        onClick={() => handleDecision('APPROVED')}
      >
        Approve
      </Button>

      <Button
        variant="contained"
        color="secondary"
        disabled={loading}
        onClick={() => handleDecision('REJECTED')}
      >
        Reject
      </Button>

      <Button
        variant="outlined"
        style={{ marginLeft: 16 }}
        disabled={loading}
        onClick={() => onMenuSelect('UNDERWRITING_APPLICATIONS')}
      >
        Back
      </Button>

      {error && (
        <Typography color="error" style={{ marginTop: 16 }}>
          {error}
        </Typography>
      )}

    </Paper>
  )
}

export default UnderwritingComplete
