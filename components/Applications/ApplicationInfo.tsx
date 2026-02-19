import React from 'react'
import {
  Grid,
  TextField,
  Button,
  Paper,
  Typography,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress
} from '@material-ui/core'
import FallbackError from '../FallbackError'

interface State {
  address: string
  dob: string
  idType: string
  idNumber: string
  success: boolean
  error: string
  fieldErrors: any
  loading: boolean
  err: boolean
}

class ApplicationInfo extends React.Component<any, State> {
  state: State = {
    address: '',
    dob: '',
    idType: '',
    idNumber: '',
    success: false,
    error: '',
    fieldErrors: {},
    loading: false,
    err: false
  }

  getApplicationId() {
    const params = new URLSearchParams(window.location.search)
    return params.get('id')
  }

  handleChange = (name: string) => (e: any) => {
    const updatedErrors = Object.assign({}, this.state.fieldErrors)
    delete updatedErrors[name]

    const newState: any = {}
    newState[name] = e.target.value
    newState.fieldErrors = updatedErrors

    this.setState(newState)
  }

  submit = async () => {
    const id = this.getApplicationId()
    const role = localStorage.getItem('role') // 🔥 Get role

    this.setState({
      error: '',
      fieldErrors: {},
      loading: true
    })

    try {
      const res = await fetch('/api/applications/' + id + '/info', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-role': role || ''   // 🔥 SEND ROLE HEADER
        },
        body: JSON.stringify({
          address: this.state.address,
          dob: this.state.dob,
          idType: this.state.idType,
          idNumber: this.state.idNumber
        })
      })

      const data = await res.json()

      if (res.ok) {
        this.setState({ success: true, loading: false })

        setTimeout(() => {
          window.location.href = '/application?id=' + id
        }, 1500)
      } else {
        if (data.errors && data.errors.fieldErrors) {
          this.setState({
            fieldErrors: data.errors.fieldErrors,
            loading: false
          })
        } else {
          this.setState({
            error: data.message || 'Failed to save info',
            loading: false
          })
        }
      }
    } catch (err) {
      this.setState({
        error: 'Server error',
        loading: false, err: true
      })
    }
  }

  goBack = () => {
    window.history.back()
  }

  render() {
    if (this.state.err) {
  return <FallbackError />
}
    const { fieldErrors, loading } = this.state

    return (
      <div
        style={{
          padding: 24,
          background: '#f4f6f8',
          minHeight: '60vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <Paper style={{ padding: 32, width: 500 }}>
          <Typography variant="title" gutterBottom>
            Applicant Information
          </Typography>

          <Grid container spacing={8}>

            <Grid item xs={12}>
              <TextField
                label="Address"
                fullWidth
                margin="normal"
                value={this.state.address}
                onChange={this.handleChange('address')}
                error={!!fieldErrors.address}
                helperText={
                  fieldErrors.address ? fieldErrors.address[0] : ''
                }
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Date of Birth"
                type="date"
                fullWidth
                margin="normal"
                InputLabelProps={{ shrink: true }}
                value={this.state.dob}
                onChange={this.handleChange('dob')}
                error={!!fieldErrors.dob}
                helperText={
                  fieldErrors.dob ? fieldErrors.dob[0] : ''
                }
              />
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth error={!!fieldErrors.idType}>
                <InputLabel>ID Type</InputLabel>
                <Select
                  value={this.state.idType}
                  onChange={this.handleChange('idType')}
                >
                  <MenuItem value="PAN">PAN</MenuItem>
                  <MenuItem value="AADHAR">AADHAR</MenuItem>
                  <MenuItem value="PASSPORT">PASSPORT</MenuItem>
                </Select>
                {fieldErrors.idType && (
                  <Typography color="error" variant="caption">
                    {fieldErrors.idType[0]}
                  </Typography>
                )}
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="ID Number"
                fullWidth
                margin="normal"
                value={this.state.idNumber}
                onChange={this.handleChange('idNumber')}
                error={!!fieldErrors.idNumber}
                helperText={
                  fieldErrors.idNumber ? fieldErrors.idNumber[0] : ''
                }
              />
            </Grid>

          </Grid>

          {this.state.error && (
            <div style={{ color: 'red', marginTop: 10 }}>
              {this.state.error}
            </div>
          )}

          <div
            style={{
              marginTop: 24,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <Button
              variant="contained"
              color="primary"
              onClick={this.goBack}
              disabled={loading}
            >
              ← Back
            </Button>

            <Button
              variant="contained"
              color="primary"
              onClick={this.submit}
              disabled={loading}
            >
              {loading ? (
                <CircularProgress size={20} style={{ color: '#fff' }} />
              ) : (
                'Submit & Continue'
              )}
            </Button>
          </div>
        </Paper>

        <Snackbar
          open={this.state.success}
          autoHideDuration={2000}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          onClose={() => this.setState({ success: false })}
        >
          <Paper
            style={{
              padding: '10px 16px',
              background: '#4caf50',
              color: '#fff',
              fontWeight: 500
            }}
          >
            Info saved successfully
          </Paper>
        </Snackbar>
      </div>
    )
  }
}

export default ApplicationInfo
