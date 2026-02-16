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

  const handleDecision = async (decision: 'APPROVED' | 'REJECTED') => {

    if (decision === 'REJECTED' && !rejectReason.trim()) {
      alert('Reject reason is required')
      return
    }

    try {
      setLoading(true)

      await axios.put(
        `/api/application/${applicationNumber}/underwriting/complete`,
        {
          decision,
          reason: decision === 'REJECTED' ? rejectReason : undefined
        }
      )

      alert(`Underwriting ${decision} successfully`)

      onMenuSelect('UNDERWRITING')

    } catch (err: any) {

      if (err.response && err.response.status === 400) {
        alert(err.response.data.message)
        return
      }

      alert('Failed to complete underwriting')

    } finally {
      setLoading(false)
    }
  }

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
          <Typography variant="subheading">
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
