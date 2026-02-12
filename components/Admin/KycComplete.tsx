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

const KycComplete: React.FC<Props> = ({ applicationNumber, onMenuSelect }) => {

  const [application, setApplication] = useState<any>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchApplication()
  }, [])

  const fetchApplication = async () => {
    try {
      const res = await axios.get(`/api/application/${applicationNumber}`)
      setApplication(res.data)
    } catch (err) {
      setError('Failed to load application')
    }
  }

  const handleDecision = async (result: 'VERIFIED' | 'FAILED') => {

    if (result === 'FAILED' && !rejectReason.trim()) {
      alert('Reject reason is required')
      return
    }

    try {
      setLoading(true)

      await axios.put(
        `/api/application/${applicationNumber}/kyc/complete`,
        {
          result,
          reason: result === 'FAILED' ? rejectReason : undefined
        }
      )

      alert(`KYC ${result} successfully`)

      onMenuSelect('KYC_APPLICATIONS')

    } catch (err) {
      alert('Failed to update KYC')
    } finally {
      setLoading(false)
    }
  }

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
          <Typography variant="subheading">
            Applicant Details
          </Typography>
          <Typography>Name: {application.applicantName}</Typography>
          <Typography>Email: {application.applicantEmail}</Typography>
          <Typography>Phone: {application.applicantPhone}</Typography>
        </Grid>

        {/* KYC Info */}
        <Grid item xs={12} sm={6}>
          <Typography variant="subheading">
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
