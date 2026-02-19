import React, { useEffect, useState } from 'react'
import DashboardLayout from '../DashboardLayout/DashboardLayout'

import {
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Grid,
  Paper,
  Avatar
} from '@material-ui/core'

import InfoIcon from '@material-ui/icons/Info';
import AssignmentIcon from '@material-ui/icons/Assignment';
import VerifiedUserIcon from '@material-ui/icons/VerifiedUser';
import GavelIcon from '@material-ui/icons/Gavel';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import HourglassEmptyIcon from '@material-ui/icons/HourglassEmpty';


import DescriptionIcon from '@material-ui/icons/Description'
import AccessTimeIcon from '@material-ui/icons/AccessTime'
import axios from 'axios'

const drawerWidth = 2
interface Application {
  _id?: string

  applicationNumber: string
  applicantName: string
  applicantEmail: string
  applicantPhone: string

  amount: number
  currency: string
  applicationType: string
  purpose: string
  purposeDescription: string

  currentStatus: string
  currentStage: string

  info?: Info
  kyc?: KYC
  underwriting?: Underwriting
  decision?: Decision

  createdAt: string
  updatedAt: string
}

interface Info {
  dob: string
  panNumber: string
  employmentType: string
  monthlyIncome: number
}

interface KYC {
  idType: string
  idNumber: string
  address: string
  status: string
  reviewReason?: string | null
  reviewedAt?: string
}

interface Underwriting {
  income: number
  expenses: number
  creditScore: number
  debtToIncomeRatio: number
  riskLevel: string
  status: string
  startedAt: string
  reviewReason?: string | null
  reviewedAt?: string
}

interface Decision {
  result: string
  decidedAt: string
  reason?: string
}




const AdminDashboard: React.FC = () => {
  const [application, setApplication] = useState<Application[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchAllApplications = async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await axios.get('/api/application/applications')

      if (!res.data.success) {
        setError(res.data.error?.message || "Failed to load applications")
        return
      }

      setApplication(res.data.data)

    } catch (err: any) {

      const status = err.response?.status
      const apiError = err.response?.data?.error

      if (status === 404 || apiError?.code === "NOT_FOUND") {
        setError("Application not found")
        return
      }

      if (status === 503 || apiError?.code === "DB_UNAVAILABLE") {
        setError("System temporarily unavailable. Please try again later.")
        return
      }

      if (status === 500 || apiError?.code === "SERVER_ERROR") {
        setError("Internal server error. Please contact support.")
        return
      }

      // Network error (server down completely)
      if (!err.response) {
        setError("Unable to connect to server.")
        return
      }

      // Fallback
      setError(apiError?.message || "Unexpected error occurred")
    }
    finally {
      setLoading(false)
    }
  }

  const stageCounts = application.reduce((acc: any, app) => {
    const stage = app.currentStage || "UNKNOWN"

    if (!acc[stage]) {
      acc[stage] = 0
    }

    acc[stage] += 1

    return acc
  }, {})

  useEffect(() => {
    fetchAllApplications()

  }, [])



  return (
    <DashboardLayout role="admin">
      <div style={{ display: 'flex' }}>

        {/* ===== TOP HEADER ===== */}
        <AppBar position="fixed" style={{ zIndex: 1201, background: '#fff', color: '#333' }}>
          <Toolbar>
            <Typography variant="title" style={{ flexGrow: 1 }}>
              Customer Support Centre
            </Typography>
            <Typography variant="body1">
              Prasan Fernando
            </Typography>
          </Toolbar>
        </AppBar>

        {/* ===== MAIN CONTENT ===== */}
        <main style={{
          flexGrow: 1,
          padding: 1,
          marginLeft: drawerWidth,
          background: '#f4f6f8',
          minHeight: '100vh'
        }}>
          <Toolbar />

          <Typography variant="display1" gutterBottom>
            Dashboard
          </Typography>

          {/* ===== STAT CARDS ===== */}
          <Grid container spacing={24}>

            {/* Card 1 */}
            <Grid item xs={12} md={3}>
              <Paper style={{ padding: 20 }}>
                <Avatar style={{ background: '#4caf50', marginBottom: 10 }}>
                  <AssignmentIcon />
                </Avatar>
                <Typography variant="subheading">
                  Total Applications
                </Typography>
                <Typography variant="headline">
                  {application.length}
                </Typography>
                <Typography variant="caption">
                  Last 24 hours
                </Typography>
              </Paper>
            </Grid>

            {/* Card 2 */}
            <Grid item xs={12} md={3}>
              <Paper style={{ padding: 20 }}>
                <Avatar style={{ background: '#ff9800', marginBottom: 10 }}>
                  <InfoIcon />
                </Avatar>
                <Typography variant="subheading">
                  Info
                </Typography>
                <Typography variant="headline">
                  {stageCounts.INFO}
                </Typography>
                <Typography variant="caption">
                  Just updated
                </Typography>
              </Paper>
            </Grid>

            {/* Card 3 */}
            <Grid item xs={12} md={3}>
              <Paper style={{ padding: 20 }}>
                <Avatar style={{ background: '#00acc1', marginBottom: 10 }}>
                  <VerifiedUserIcon />
                </Avatar>
                <Typography variant="subheading">
                  KYC
                </Typography>
                <Typography variant="headline">
                  {stageCounts.KYC}
                </Typography>
                <Typography variant="caption">
                  Just updated
                </Typography>
              </Paper>
            </Grid>

            {/* Card 4 */}
            <Grid item xs={12} md={3}>
              <Paper style={{ padding: 20 }}>
                <Avatar style={{ background: '#f44336', marginBottom: 10 }}>
                  <GavelIcon />
                </Avatar>
                <Typography variant="subheading">
                  UNDERWRITING
                </Typography>
                <Typography variant="headline">
                  {stageCounts.UNDERWRITING}
                </Typography>
                <Typography variant="caption">
                  Tracked by Gatekeeper
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={3}>
              <Paper style={{ padding: 20 }}>
                <Avatar style={{ background: '#f44336', marginBottom: 10 }}>
                  <CheckCircleIcon />
                </Avatar>
                <Typography variant="subheading">
                  COMPLETED
                </Typography>
                <Typography variant="headline">
                  {stageCounts.COMPLETED}
                </Typography>
                <Typography variant="caption">
                  Tracked by Gatekeeper
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={12} md={3}>
              <Paper style={{ padding: 20 }}>
                <Avatar style={{ background: '#f44336', marginBottom: 10 }}>
                  <HourglassEmptyIcon />
                </Avatar>
                <Typography variant="subheading">
                  DECISION
                </Typography>
                <Typography variant="headline">
                  {stageCounts.DECISION}
                </Typography>
                <Typography variant="caption">
                  Tracked by Gatekeeper
                </Typography>
              </Paper>
            </Grid>

          </Grid>

          {/* ===== CHART ROW ===== */}
          <Grid container spacing={24} style={{ marginTop: 24 }}>

            <Grid item xs={12} md={6}>
              <Paper style={{
                padding: 20,
                height: 250,
                background: '#4caf50',
                color: '#fff'
              }}>
                <Typography variant="title">
                  Pipeline: Offers Made
                </Typography>
                <Typography variant="caption">
                  Offers Made Weekly
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper style={{
                padding: 20,
                height: 250,
                background: '#ff9800',
                color: '#fff'
              }}>
                <Typography variant="title">
                  Pipeline: Offers Approved
                </Typography>
                <Typography variant="caption">
                  Offers Approved Weekly
                </Typography>
              </Paper>
            </Grid>

          </Grid>

          {/* ===== BOTTOM CARD ===== */}
          <Grid container spacing={24} style={{ marginTop: 24 }}>
            <Grid item xs={12}>
              <Paper style={{
                padding: 20,
                height: 200,
                background: '#f44336',
                color: '#fff'
              }}>
                <Typography variant="title">
                  Top Five Partners
                </Typography>
                <Typography variant="caption">
                  Total Monthly Approved Value
                </Typography>
              </Paper>
            </Grid>
          </Grid>

        </main>
      </div>
    </DashboardLayout>
  )
}

export default AdminDashboard