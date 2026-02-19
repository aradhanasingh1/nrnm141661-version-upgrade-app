import React, { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Paper,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  Button,
  CircularProgress
} from '@material-ui/core'

interface Application {
  applicationNumber: string
  applicantName: string
  applicantEmail: string
  applicantPhone: string
  amount: number
  currency: string
  applicationType: string
  purpose: string
  purposeDescription: string
  currentStage?: string
  currentStatus?: string
}

interface Props {
  onMenuSelect: (view: string) => void
  onMenuSelect2: (view: string, applicationNumber: string) => void
}

const ViewApplications: React.FC<Props> = ({
  onMenuSelect,
  onMenuSelect2
}) => {

  const [applications, setApplications] = useState<Application[]>([])
  const [searchValue, setSearchValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  /* ==============================
     FETCH ALL APPLICATIONS
  ============================== */

  const fetchAllApplications = async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await axios.get('/api/application/applications')

      if (!res.data.success) {
        setError(res.data.error?.message || "Failed to load applications")
        return
      }

      setApplications(res.data.data)
    } catch (err: any) {

      const apiError = err.response?.data?.error

      if (apiError) {
        if (apiError.code === "SERVER_ERROR") {
          onMenuSelect("SERVER_FALLBACK")
        }
        setError(apiError.message)
      } else {
        setError("Unexpected server error")
      }

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllApplications()
  }, [])

  /* ==============================
     SEARCH APPLICATION
  ============================== */

  const handleSearch = async () => {

    if (!searchValue.trim()) {
      fetchAllApplications()
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await axios.get(
        `/api/application/${searchValue.trim()}`
      )

      if (!res.data.success) {
        setError(res.data.error?.message || "Search failed")
        setApplications([])
        return
      }

      setApplications([res.data.data])

    } catch (err: any) {

      const apiError = err.response?.data?.error

      if (apiError?.code === "NOT_FOUND") {
        setError("Application not found")
      } else if (apiError?.code === "SERVER_ERROR") {
        if (err.response?.status === 500) {
          onMenuSelect('SERVER_FALLBACK')
          return
        }

      } else if (apiError) {
        setError(apiError.message)
      } else {
        setError("Unexpected error occurred")
      }

      setApplications([])

    } finally {
      setLoading(false)
    }
  }

  /* ==============================
     RENDER
  ============================== */

  return (

    <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

      <Typography variant="title" gutterBottom>
        Applications
      </Typography>

      {/* Search Bar */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        <TextField
          label="Application Number"
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
          disabled={loading}
        />

        <Button
          variant="contained"
          color="primary"
          onClick={handleSearch}
          disabled={loading}
        >
          Search
        </Button>

        <Button
          variant="outlined"
          onClick={fetchAllApplications}
          disabled={loading}
        >
          Reset
        </Button>

        <Button
          variant="outlined"
          onClick={() => onMenuSelect('CREATE_APP')}
          disabled={loading}
        >
          Create
        </Button>
      </div>

      {/* ✅ LOADING STATE (Same Style as AuditTrail) */}
      {loading && (
        <div style={{ textAlign: "center", marginTop: 40 }}>
          <CircularProgress size={28} />
          <Typography style={{ marginTop: 12 }}>
            Loading applications...
          </Typography>
        </div>
      )}

      {/* ✅ ERROR STATE */}
      {!loading && error && (
        <Typography color="error" style={{ marginBottom: 16 }}>
          {error}
        </Typography>
      )}

      {/* ✅ TABLE */}
      {!loading && !error && (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Application #</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Currency</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Purpose</TableCell>
              <TableCell>Description</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {applications.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  No applications found
                </TableCell>
              </TableRow>
            )}

            {applications.map(app => (
              <TableRow
                key={app.applicationNumber}
                hover
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  onMenuSelect2('APP_DETAIL', app.applicationNumber)
                }
              >
                <TableCell>{app.applicationNumber}</TableCell>
                <TableCell>{app.applicantName}</TableCell>
                <TableCell>{app.applicantEmail}</TableCell>
                <TableCell>{app.applicantPhone}</TableCell>
                <TableCell>{app.amount}</TableCell>
                <TableCell>{app.currency}</TableCell>
                <TableCell>{app.applicationType}</TableCell>
                <TableCell>{app.purpose}</TableCell>
                <TableCell>{app.purposeDescription}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

    </Paper>
  )
}

export default ViewApplications
