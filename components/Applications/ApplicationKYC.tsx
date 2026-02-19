import React from 'react'
import {
  Grid,
  TextField,
  Button,
  Paper,
  Typography,
  Snackbar,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  DialogActions,
  DialogContent,
  Dialog
} from '@material-ui/core'
import FallbackError from '../FallbackError'

interface State {
  idType: string
  idNumber: string
  address: string
  fieldErrors: any
  success: boolean
  kycStatus: string
  apiMessage: string
  role: string
  loading: boolean
  document: string
  openPreview: boolean
  error: boolean
}

class ApplicationKYC extends React.Component<any, State> {
  constructor(props: any) {
    super(props)

    this.state = {
      idType: '',
      idNumber: '',
      address: '',
      fieldErrors: {},
      success: false,
      kycStatus: '',
      apiMessage: '',
      role: 'USER',
      loading: true,
      document: '',
      openPreview: false,
      error: false
    }
  }

  async componentDidMount() {
    if (typeof window !== 'undefined') {
      const roleFromStorage = localStorage.getItem('role')
      const id = this.getApplicationId()

      const res = await fetch(`/api/applications/${id}`)
      const app = await res.json()

      this.setState({
        role: roleFromStorage || 'USER',
        idType: app.kyc?.idType || '',
        idNumber: app.kyc?.idNumber || '',
        address: app.kyc?.address || '',
        kycStatus: app.kyc?.status || '',
        document: app.kyc?.document || '',   // ✅ FIXED
        loading: false
      })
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

  handleChange(name: string) {
    return (e: any) => {
      var updatedErrors = Object.assign({}, this.state.fieldErrors)
      updatedErrors[name] = undefined

      var newState: any = {}
      newState[name] = e.target.value
      newState.fieldErrors = updatedErrors

      this.setState(newState)
    }
  }

  handleFileUpload = (e: any) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()

    reader.onloadend = () => {
      this.setState({
        document: reader.result as string
      })
    }

    reader.readAsDataURL(file)
  }

  downloadDocument = () => {
    const link = document.createElement('a')
    link.href = this.state.document
    link.download = 'kyc-document'
    link.click()
  }

  submitKYC = async () => {
    const id = this.getApplicationId()
    const role = localStorage.getItem('role')
    const { idType, idNumber, address } = this.state

    try {
      const res = await fetch(`/api/applications/${id}/kyc/submit`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-role': role || ''
        },
        body: JSON.stringify({
          idType: idType,
          idNumber: idNumber,
          address: address,
          document: this.state.document
        })
      })

      const data = await res.json()

      if (!res.ok) {
        alert(data.message)
        return
      }

      this.setState({
        success: true,
        kycStatus: 'SUBMITTED',
        apiMessage: 'KYC submitted successfully.'
      })

      setTimeout(() => {
        window.location.href = '/application?id=' + id
      }, 1500)

    } catch (err) {
      this.setState({loading: false, error: true })
      alert('Error submitting KYC')
    }
  }

  verifyKYC = async (result: 'VERIFIED' | 'FAILED') => {
    const id = this.getApplicationId()

    try {
    const res = await fetch(`/api/applications/${id}/kyc/complete`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-role': this.state.role
      },
      body: JSON.stringify({ result: result })
    })

    const data = await res.json()

    if (!res.ok) {
      alert(data.message)
      return
    }

    this.setState({
      success: true,
      kycStatus: result,
      apiMessage: data.message
    })

    setTimeout(() => {
      window.location.href = '/application?id=' + id
    }, 1500)
  
}catch (err) {
    this.setState({ loading: false, error: true })
}
  }

  render() {
    if (this.state.error) {
  return <FallbackError />
}
    const {
      idType,
      idNumber,
      address,
      success,
      kycStatus,
      apiMessage,
      role,
      loading,
      document,
      openPreview
    } = this.state

    if (loading) {
      return <div style={{ padding: 50 }}>Loading...</div>
    }

    const isAdmin = role === 'ADMIN'
    const isPdf = document?.includes('application/pdf')

    return (
      <div
        style={{
          minHeight: '50vh',
          background: '#f4f6f8',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24
        }}
      >
        <Paper elevation={4} style={{ width: 540, padding: 32 }}>
          <Typography
            variant="title"
            style={{ marginBottom: 24, fontWeight: 600 }}
          >
            KYC Verification
          </Typography>

          {kycStatus && (
            <Chip
              label={'KYC Status: ' + kycStatus}
              style={{
                marginBottom: 20,
                backgroundColor:
                  kycStatus === 'VERIFIED'
                    ? '#4caf50'
                    : kycStatus === 'FAILED'
                    ? '#f44336'
                    : '#ff9800',
                color: '#fff'
              }}
            />
          )}

          <Grid container spacing={8}>
            <Grid item xs={12}>
              <FormControl fullWidth disabled={isAdmin}>
                <InputLabel>ID Type</InputLabel>
                <Select
                  value={idType}
                  onChange={this.handleChange('idType')}
                >
                  <MenuItem value="AADHAR">Aadhar</MenuItem>
                  <MenuItem value="PAN">PAN</MenuItem>
                  <MenuItem value="PASSPORT">Passport</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="ID Number"
                fullWidth
                value={idNumber}
                disabled={isAdmin}
                onChange={this.handleChange('idNumber')}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Address"
                fullWidth
                value={address}
                disabled={isAdmin}
                onChange={this.handleChange('address')}
              />
            </Grid>

            {/* Upload / Preview Section */}
            <Grid item xs={12}>
              {!isAdmin && (
                <div style={{ marginTop: 10 }}>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={this.handleFileUpload}
                  />
                  {document && (
                    <Typography variant="caption" color="textSecondary">
                      Document selected
                    </Typography>
                  )}
                </div>
              )}

              {isAdmin && this.state.document && (
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => this.setState({ openPreview: true })}
                >
                  Preview Document
                </Button>
              )}
            </Grid>
          </Grid>
          

          <div
            style={{
              marginTop: 28,
              display: 'flex',
              justifyContent: 'space-between'
            }}
          >
            <Button
              variant="outlined"
              color="primary"
              onClick={this.goBack}
            >
              ← Back
            </Button>

            {!isAdmin && (
              <Button
                variant="contained"
                color="primary"
                onClick={this.submitKYC}
              >
                Submit KYC
              </Button>
            )}

            {isAdmin && kycStatus === 'SUBMITTED' && (
              <div>
                <Button
                  variant="contained"
                  style={{
                    background: '#4caf50',
                    color: '#fff',
                    marginRight: 10
                  }}
                  onClick={() => this.verifyKYC('VERIFIED')}
                >
                  Verify
                </Button>

                <Button
                  variant="contained"
                  style={{
                    background: '#f44336',
                    color: '#fff'
                  }}
                  onClick={() => this.verifyKYC('FAILED')}
                >
                  Reject
                </Button>
              </div>
            )}
          </div>
        </Paper>
        <Dialog
          open={openPreview}
          onClose={() => this.setState({ openPreview: false })}
        //   fullScreen
        >
          <DialogContent
            style={{
              background: '#f4f6f8',
              padding: 20,
              overflow: 'auto'
            }}
          >
            <Typography
              variant="title"
              style={{ marginBottom: 20, fontWeight: 600 }}
            >
              KYC Document Preview
            </Typography>

            {this.state.document.startsWith('data:application/pdf') ? (
              <iframe
                src={document}
                title="PDF Preview"
                style={{
                  width: '100vh',
                  height: '60vh',
                  border: 'none'
                }}
              />
            ) : (
              <img
                src={document}
                alt="KYC Document"
                style={{
                  width: '100%',
                  maxHeight: '85vh',
                  objectFit: 'contain'
                }}
              />
            )}
          </DialogContent>

          <DialogActions>
            <Button
              onClick={this.downloadDocument}
              color="primary"
              variant="contained"
            >
              Download
            </Button>

            <Button
              onClick={() => this.setState({ openPreview: false })}
              variant="outlined"
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={success}
          autoHideDuration={2500}
          onClose={() => this.setState({ success: false })}
        >
          <Paper style={{ padding: 10 }}>
            {apiMessage}
          </Paper>
        </Snackbar>
      </div>
    )
  }
}

export default ApplicationKYC
