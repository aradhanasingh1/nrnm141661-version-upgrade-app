import React from 'react'
import {
  Paper,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Grid,
  Divider,
  Chip
} from '@material-ui/core'
import FallbackError from '../FallbackError'

interface State {
  role: string
  loading: boolean
  openRejectDialog: boolean
  openApproveDialog: boolean
  rejectReason: string
  success: boolean
  message: string
  decisionStatus: string
  error: boolean
}

class ApplicationDecision extends React.Component<any, State> {
  constructor(props: any) {
    super(props)

    this.state = {
      role: 'USER',
      loading: false,
      openRejectDialog: false,
      openApproveDialog: false,
      rejectReason: '',
      success: false,
      message: '',
      decisionStatus: '',
      error: false
    }
  }

  async componentDidMount() {
    if (typeof window !== 'undefined') {
      const role = localStorage.getItem('role')
      const id = this.getApplicationId()

      try {
        const res = await fetch(`/api/applications/${id}`)
        const app = await res.json()

        this.setState({
          role: role || 'USER',
          decisionStatus: app.decision?.status || '',
        })
      } catch (err) {
      this.setState({ loading: false, error: true })
    }
    }
  }

  getApplicationId() {
    const params = new URLSearchParams(window.location.search)
    return params.get('id')
  }

  goBack = () => {
    const id = this.getApplicationId()
    window.location.href = '/application?id=' + id
  }

  approve = async () => {
    const id = this.getApplicationId()

    this.setState({ loading: true })

    try {
      const res = await fetch(
        `/api/applications/${id}/decision/approve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-role': this.state.role
          }
        }
      )

      const data = await res.json()
      this.setState({ loading: false })

      if (!res.ok) {
        alert(data.message)
        return
      }

      this.setState({
        success: true,
        message: data.message,
        decisionStatus: 'APPROVED',
        openApproveDialog: false
      })

      setTimeout(() => {
        window.location.href = '/application?id=' + id
      }, 1500)
    } catch (err) {
      this.setState({ loading: false, error: true })
      alert('Error approving application')
    }
  }

  reject = async () => {
    const id = this.getApplicationId()

    if (!this.state.rejectReason) {
      alert('Rejection reason required')
      return
    }

    this.setState({ loading: true })

    try {
      const res = await fetch(
        `/api/applications/${id}/decision/reject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-role': this.state.role
          },
          body: JSON.stringify({
            reason: this.state.rejectReason
          })
        }
      )

      const data = await res.json()
      this.setState({ loading: false })

      if (!res.ok) {
        alert(data.message)
        return
      }

      this.setState({
        success: true,
        message: data.message,
        decisionStatus: 'REJECTED',
        openRejectDialog: false,
        rejectReason: ''
      })

      setTimeout(() => {
        window.location.href = '/application?id=' + id
      }, 1500)
    } catch (err) {
      this.setState({ loading: false, error: true })
      alert('Error rejecting application')
    }
  }

  render() {
    if (this.state.error) {
  return <FallbackError />
}
    const {
      role,
      openRejectDialog,
      openApproveDialog,
      success,
      message,
      loading,
      rejectReason,
      decisionStatus
    } = this.state

    const isAdmin = role === 'ADMIN'
    const alreadyDecided =
      decisionStatus === 'APPROVED' ||
      decisionStatus === 'REJECTED'

    const getDecisionColor = () => {
      if (decisionStatus === 'APPROVED') return '#4caf50'
      if (decisionStatus === 'REJECTED') return '#f44336'
      return '#9e9e9e'
    }

    return (
      <div style={{ padding: 32, display: 'flex', justifyContent: 'center' }}>
        <Paper style={{ padding: 32, width: 520 }}>

          <Typography
            variant="title"
            style={{ marginBottom: 10, fontWeight: 600 }}
          >
            Final Decision
          </Typography>

          <Divider style={{ marginBottom: 20 }} />

          {decisionStatus && (
            <Chip
              label={'Current Status: ' + decisionStatus}
              style={{
                marginBottom: 20,
                backgroundColor: getDecisionColor(),
                color: '#fff'
              }}
            />
          )}

          {isAdmin ? (
            alreadyDecided ? (
              <Typography color="textSecondary">
                Decision already taken. No further action allowed.
              </Typography>
            ) : (
              <Grid container spacing={16}>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={loading}
                    style={{
                      background: '#4caf50',
                      color: '#fff',
                      height: 48
                    }}
                    onClick={() =>
                      this.setState({ openApproveDialog: true })
                    }
                  >
                    Approve
                  </Button>
                </Grid>

                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={loading}
                    style={{
                      background: '#f44336',
                      color: '#fff',
                      height: 48
                    }}
                    onClick={() =>
                      this.setState({ openRejectDialog: true })
                    }
                  >
                    Reject
                  </Button>
                </Grid>
              </Grid>
            )
          ) : (
            <Typography color="textSecondary">
              Only ADMIN can take final decision.
            </Typography>
          )}

          <Button
            variant="outlined"
            color="primary"
            style={{ marginTop: 30 }}
            onClick={this.goBack}
          >
            ← Back
          </Button>
        </Paper>

        {/* ================= Approve Confirmation Dialog ================= */}
        <Dialog
          open={openApproveDialog}
          onClose={() =>
            this.setState({ openApproveDialog: false })
          }
        >
          <DialogTitle style={{ fontWeight: 600 }}>
            Confirm Approval
          </DialogTitle>

          <DialogContent>
            <Typography>
              Are you sure you want to approve this application?
            </Typography>
          </DialogContent>

          <DialogActions>
            <Button
              onClick={() =>
                this.setState({ openApproveDialog: false })
              }
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              style={{ background: '#4caf50', color: '#fff' }}
              onClick={this.approve}
            >
              Confirm Approve
            </Button>
          </DialogActions>
        </Dialog>

        {/* ================= Reject Dialog ================= */}
        <Dialog
          open={openRejectDialog}
          onClose={() =>
            this.setState({ openRejectDialog: false })
          }
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle style={{ fontWeight: 600 }}>
            Reject Application
          </DialogTitle>

          <DialogContent>
            <Typography
              variant="body2"
              style={{ marginBottom: 15 }}
            >
              Please provide a valid reason for rejection.
            </Typography>

            <TextField
              label="Rejection Reason"
              fullWidth
              multiline
              rows={4}
            //   variant="outlined"
              value={rejectReason}
              onChange={(e) =>
                this.setState({ rejectReason: e.target.value })
              }
            />
          </DialogContent>

          <DialogActions>
            <Button
              onClick={() =>
                this.setState({ openRejectDialog: false })
              }
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              style={{ background: '#f44336', color: '#fff' }}
              onClick={this.reject}
            >
              Confirm Reject
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={success}
          autoHideDuration={2500}
          onClose={() => this.setState({ success: false })}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Paper style={{ padding: 12 }}>
            {message}
          </Paper>
        </Snackbar>
      </div>
    )
  }
}

export default ApplicationDecision
