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

const KycComplete: React.FC<Props> = ({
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
        setError("KYC already processed.")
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
     COMPLETE KYC
  ============================== */

  const handleDecision = async (result: 'VERIFIED' | 'FAILED') => {

    if (result === 'FAILED' && !rejectReason.trim()) {
      setError("Reject reason is required")
      return
    }

    try {
      setLoading(true)
      setError(null)

      const res = await axios.put(
        `/api/application/${applicationNumber}/kyc/complete`,
        {
          result,
          reason: result === 'FAILED' ? rejectReason : undefined
        }
      )

      if (!res.data.success) {
        setError(res.data.error?.message || "Failed to update KYC")
        return
      }

      alert(res.data.message)

      onMenuSelect('KYC_APPLICATIONS')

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
    return <Typography>Loading KYC details...</Typography>
  }

  return (
    <Paper style={{ padding: 24, width: '100%' }}>

      <Typography variant="title" gutterBottom>
        KYC Review - {application.applicationNumber}
      </Typography>

      <Divider style={{ marginBottom: 20 }} />

      <Grid container spacing={24}>

        {/* Applicant Info */}
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle1">
            Applicant Details
          </Typography>
          <Typography>Name: {application.applicantName}</Typography>
          <Typography>Email: {application.applicantEmail}</Typography>
          <Typography>Phone: {application.applicantPhone}</Typography>
        </Grid>

        {/* KYC Info */}
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle1">
            KYC Details
          </Typography>
          <Typography>ID Type: {application.kyc?.idType}</Typography>
          <Typography>ID Number: {application.kyc?.idNumber}</Typography>
          <Typography>Address: {application.kyc?.address}</Typography>

          <Chip
            label={`Status: ${application.kyc?.status}`}
            color="primary"
            style={{ marginTop: 10 }}
          />
        </Grid>

      </Grid>

      <Divider style={{ margin: '20px 0' }} />

      {/* Reject Reason */}
      <TextField
        label="Reject Reason (required if failing)"
        fullWidth
        multiline
        rows={3}
        value={rejectReason}
        onChange={(e) => setRejectReason(e.target.value)}
        disabled={loading}
        style={{ marginBottom: 20 }}
      />

      {/* Action Buttons */}
      <Button
        variant="contained"
        color="primary"
        disabled={loading}
        style={{ marginRight: 16 }}
        onClick={() => handleDecision('VERIFIED')}
      >
        Approve (Verify)
      </Button>

      <Button
        variant="contained"
        color="secondary"
        disabled={loading}
        onClick={() => handleDecision('FAILED')}
      >
        Reject (Fail)
      </Button>

      <Button
        variant="outlined"
        style={{ marginLeft: 16 }}
        disabled={loading}
        onClick={() => onMenuSelect('KYC_APPLICATIONS')}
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

export default KycComplete
