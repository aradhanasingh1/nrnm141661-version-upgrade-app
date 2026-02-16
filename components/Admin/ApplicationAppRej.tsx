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

const ApplicationAppRej: React.FC<Props> = ({ applicationNumber, onMenuSelect }) => {

  const [application, setApplication] = useState<any>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchApplication()
  }, [])

  const fetchApplication = async () => {
    try {
      const res = await axios.get(`/api/application/${applicationNumber}`)
      setApplication(res.data)
    } catch (err: any) {
      if (err.response && err.response.status === 400) {
        alert(err.response.data.error)
        onMenuSelect('APPLICATION_DECISION')
        return
      }
      setError('Failed to load application')
    }
  }

  const handleApprove = async () => {
    try {
      setLoading(true)

      const res = await axios.post(
        `/api/application/${applicationNumber}/decision/approve`
      )

      alert(res.data.message)
      onMenuSelect('APPLICATION_DECISION')

    } catch (err: any) {
      if (err.response && err.response.status === 400) {
        alert(err.response.data.error)
      }
      alert('Approval failed')
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {

    if (!reason.trim()) {
      setError('Rejection reason is required')
      return
    }

    try {
      setLoading(true)

      const res = await axios.post(
        `/api/application/${applicationNumber}/decision/reject`,
        { reason }
      )

      alert(res.data.message)
      onMenuSelect('APPLICATION_DECISION')

    } catch (err: any) {
      if (err.response && err.response.status === 400) {
        alert(err.response.data.error)
        return
      }
      alert('Rejection failed')
    } finally {
      setLoading(false)
    }
  }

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
          <Typography variant="subheading">
            Applicant
          </Typography>
          <Typography>Name: {application.applicantName}</Typography>
          <Typography>Email: {application.applicantEmail}</Typography>
          <Typography>Amount: {application.currency} {application.amount}</Typography>
        </Grid>

        <Grid item xs={12} sm={6}>
          <Typography variant="subheading">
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
            setError('')
          }}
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
          onClick={() => onMenuSelect('APPLICATION_DECISION')}
        >
          Back
        </Button>

      </div>
    </Paper>
  )
}

export default ApplicationAppRej
