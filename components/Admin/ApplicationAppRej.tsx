import React, { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Paper,
  Typography,
  Divider,
  Grid,
  Button,
  TextField,
  FormControl,
  FormHelperText
} from '@material-ui/core'

interface Props {
  applicationNumber: string
  onMenuSelect: (view: string) => void
}

const ApplicationAppRej: React.FC<Props> = ({
  applicationNumber,
  onMenuSelect
}) => {

  const [application, setApplication] = useState<any>(null)
  const [reason, setReason] = useState('')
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
        setError("Decision already taken.")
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
     APPROVE APPLICATION
  ============================== */

  const handleApprove = async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await axios.post(
        `/api/application/${applicationNumber}/decision/approve`
      )

      if (!res.data.success) {
        setError(res.data.error?.message || "Approval failed")
        return
      }

      alert(res.data.message)
      onMenuSelect('APPLICATION_DECISION')

    } catch (err) {
      handleApiError(err)
    } finally {
      setLoading(false)
    }
  }

  /* ==============================
     REJECT APPLICATION
  ============================== */

  const handleReject = async () => {

    if (!reason.trim()) {
      setError("Rejection reason is required")
      return
    }

    try {
      setLoading(true)
      setError(null)

      const res = await axios.post(
        `/api/application/${applicationNumber}/decision/reject`,
        { reason }
      )

      if (!res.data.success) {
        setError(res.data.error?.message || "Rejection failed")
        return
      }

      alert(res.data.message)
      onMenuSelect('APPLICATION_DECISION')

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
    return <Typography>Loading decision details...</Typography>
  }

  return (
    <Paper style={{ padding: 24 }}>

      <Typography variant="title" gutterBottom>
        Final Decision
      </Typography>

      <Divider style={{ marginBottom: 20 }} />

      <Grid container spacing={16}>

        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle1">
            Applicant
          </Typography>
          <Typography>Name: {application.applicantName}</Typography>
          <Typography>Email: {application.applicantEmail}</Typography>
          <Typography>
            Amount: {application.currency} {application.amount}
          </Typography>
        </Grid>

        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle1">
            Underwriting
          </Typography>
          <Typography>Status: {application.underwriting?.status}</Typography>
          <Typography>Risk Level: {application.underwriting?.riskLevel}</Typography>
          <Typography>Credit Score: {application.underwriting?.creditScore}</Typography>
          <Typography>
            DTI Ratio:{' '}
            {typeof application.underwriting?.debtToIncomeRatio === 'number'
              ? `${(application.underwriting.debtToIncomeRatio * 100).toFixed(0)}%`
              : 'N/A'}
          </Typography>
        </Grid>

      </Grid>

      <Divider style={{ margin: '20px 0' }} />

      <FormControl fullWidth error={!!error}>
        <TextField
          label="Rejection Reason"
          multiline
          rows={3}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value)
            setError(null)
          }}
          disabled={loading}
        />
        {error && <FormHelperText>{error}</FormHelperText>}
      </FormControl>

      <div style={{ marginTop: 20 }}>

        <Button
          variant="contained"
          color="primary"
          disabled={loading}
          style={{ marginRight: 16 }}
          onClick={handleApprove}
        >
          Approve
        </Button>

        <Button
          variant="contained"
          color="secondary"
          disabled={loading}
          style={{ marginRight: 16 }}
          onClick={handleReject}
        >
          Reject
        </Button>

        <Button
          variant="outlined"
          disabled={loading}
          onClick={() => onMenuSelect('APPLICATION_DECISION')}
        >
          Back
        </Button>

      </div>

    </Paper>
  )
}

export default ApplicationAppRej
