import React from "react"
import Router, { withRouter } from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Grid from "@material-ui/core/Grid"
import Divider from "@material-ui/core/Divider"
import CircularProgress from "@material-ui/core/CircularProgress"

import TextField from "@material-ui/core/TextField"
import FormControl from "@material-ui/core/FormControl"
import InputLabel from "@material-ui/core/InputLabel"
import Select from "@material-ui/core/Select"
import MenuItem from "@material-ui/core/MenuItem"

import Snackbar from "@material-ui/core/Snackbar"
import SnackbarContent from "@material-ui/core/SnackbarContent"

import Chip from "@material-ui/core/Chip"
import Switch from "@material-ui/core/Switch"
import FormControlLabel from "@material-ui/core/FormControlLabel"

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  currentStage: StageType
  currentStatus?: string
  kyc?: any
}

interface State {
  loading: boolean
  saving: boolean
  completing: boolean
  retrying: boolean
  app: AppDoc | null

  idType: "AADHAAR" | "PAN" | "PASSPORT" | "DRIVING_LICENSE"
  idNumber: string

  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string

  simulateVerified: boolean

  snackbarOpen: boolean
  snackbarMsg: string
  snackbarType: "success" | "error" | "warning"
}

class KycStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    saving: false,
    completing: false,
    retrying: false,
    app: null,

    idType: "AADHAAR",
    idNumber: "",

    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",

    simulateVerified: true,

    snackbarOpen: false,
    snackbarMsg: "",
    snackbarType: "success"
  }

  componentDidMount() {
    this.load()
  }

  showSnack = (msg: string, type: "success" | "error" | "warning" = "success") => {
    this.setState({
      snackbarOpen: true,
      snackbarMsg: msg,
      snackbarType: type
    })
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true })

    try {
      const res = await fetch(`/api/applications/${id}`)
      const data = await res.json()

      if (!res.ok) {
        this.setState({ loading: false })
        return this.showSnack(data.message || "Failed to load application", "error")
      }

      const app = data.application
      const kyc = app?.kyc || {}

      this.setState({
        loading: false,
        app,

        idType: kyc.idType || "AADHAAR",
        idNumber: kyc.idNumber || "",

        addressLine1: kyc.addressLine1 || "",
        addressLine2: kyc.addressLine2 || "",
        city: kyc.city || "",
        state: kyc.state || "",
        postalCode: kyc.postalCode || "",
        country: kyc.country || "India"
      })
    } catch (err) {
      this.setState({ loading: false })
      return this.showSnack("Network error", "error")
    }
  }

  validate = () => {
    const s = this.state

    if (!s.idType) return "ID Type is required"
    if (!s.idNumber.trim()) return "ID Number is required"

    if (!s.addressLine1.trim()) return "Address Line 1 is required"
    if (!s.city.trim()) return "City is required"
    if (!s.state.trim()) return "State is required"
    if (!s.postalCode.trim()) return "Postal Code is required"
    if (!s.country.trim()) return "Country is required"

    return null
  }

  submitKyc = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    const err = this.validate()
    if (err) return this.showSnack(err, "warning")

    this.setState({ saving: true })

    try {
      const res = await fetch(`/api/applications/${id}/kyc/submit`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idType: this.state.idType,
          idNumber: this.state.idNumber,

          addressLine1: this.state.addressLine1,
          addressLine2: this.state.addressLine2,
          city: this.state.city,
          state: this.state.state,
          postalCode: this.state.postalCode,
          country: this.state.country
        })
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({ saving: false })
        return this.showSnack(data.message || "KYC submit failed", "error")
      }

      this.setState({ saving: false, app: data.application })
      this.showSnack("KYC submitted successfully!", "success")
    } catch (err) {
      this.setState({ saving: false })
      return this.showSnack("Network error", "error")
    }
  }

  completeKyc = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ completing: true })

    try {
      const res = await fetch(`/api/applications/${id}/kyc/complete`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verified: this.state.simulateVerified
        })
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({ completing: false })
        return this.showSnack(data.message || "KYC completion failed", "error")
      }

      this.setState({ completing: false, app: data.application })

      if (this.state.simulateVerified) {
        this.showSnack("KYC VERIFIED! Moving to Underwriting...", "success")
        setTimeout(() => {
          Router.push(`/applications/underwriting?id=${id}`)
        }, 900)
      } else {
        this.showSnack("KYC FAILED. Application is now rejected.", "error")
      }
    } catch (err) {
      this.setState({ completing: false })
      return this.showSnack("Network error", "error")
    }
  }

  retryKycAdmin = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ retrying: true })

    try {
      const res = await fetch(`/api/applications/${id}/kyc/retry`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" }
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({ retrying: false })
        return this.showSnack(data.message || "Retry failed", "error")
      }

      this.setState({ retrying: false, app: data.application })
      this.showSnack("Admin override done. KYC reset.", "success")
    } catch (err) {
      this.setState({ retrying: false })
      return this.showSnack("Network error", "error")
    }
  }

  getKycChip = () => {
    const kyc = this.state.app?.kyc
    if (!kyc) return null

    if (kyc.status === "SUBMITTED") {
      return <Chip label="KYC SUBMITTED" style={{ fontWeight: 900 }} />
    }

    if (kyc.status === "COMPLETED") {
      if (kyc.verificationResult === "VERIFIED") {
        return (
          <Chip
            label="KYC VERIFIED"
            style={{ fontWeight: 900, background: "#d4f7d4" }}
          />
        )
      }
      if (kyc.verificationResult === "FAILED") {
        return (
          <Chip
            label="KYC FAILED"
            style={{ fontWeight: 900, background: "#ffd7d7" }}
          />
        )
      }
    }

    return null
  }

  sectionTitle = (title: string, subtitle?: string) => {
    return (
      <div style={{ marginTop: 10, marginBottom: 10 }}>
        <Typography style={{ fontWeight: 900, fontSize: 15 }}>{title}</Typography>
        {subtitle && (
          <Typography style={{ color: "#666", marginTop: 3, fontSize: 13 }}>
            {subtitle}
          </Typography>
        )}
        <Divider style={{ marginTop: 10 }} />
      </div>
    )
  }

  render() {
    const id = this.props.router?.query?.id
    const app = this.state.app
    const kyc = app?.kyc

    const rejected = app?.currentStatus === "REJECTED"

    const isAdmin =
      this.props?.user?.role === "ADMIN" ||
      this.props?.auth?.user?.role === "ADMIN"

    return (
      <AppLayout title="KYC Step">
        <Button onClick={() => Router.push(`/applications/detail?id=${id}`)}>
          ← Back to Detail
        </Button>

        <Paper style={{ padding: 20, marginTop: 16, borderRadius: 14 }}>
          <Typography style={{ fontWeight: 900, fontSize: 18 }}>
            KYC Verification (Day 5)
          </Typography>

          <Typography style={{ marginTop: 8, color: "#666" }}>
            Submit KYC and simulate verification result.
          </Typography>

          <Divider style={{ marginTop: 14, marginBottom: 18 }} />

          {this.state.loading && (
            <div style={{ padding: 20 }}>
              <CircularProgress />
            </div>
          )}

          {!this.state.loading && app && (
            <>
              <Paper
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "#f7f9fc",
                  border: "1px solid #eef2f7",
                  marginBottom: 18,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap"
                }}
              >
                <div>
                  <Typography style={{ fontWeight: 800 }}>
                    Applicant: {app.firstName} {app.lastName}
                  </Typography>
                  <Typography style={{ color: "#666", marginTop: 4 }}>
                    Email: {app.email}
                  </Typography>

                  {rejected && (
                    <Typography style={{ color: "red", marginTop: 6 }}>
                      This application is REJECTED due to failed KYC.
                    </Typography>
                  )}
                </div>

                <div>{this.getKycChip()}</div>
              </Paper>

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  {this.sectionTitle("Identity Verification")}
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>ID Type *</InputLabel>
                    <Select
                      value={this.state.idType}
                      onChange={e =>
                        this.setState({ idType: e.target.value as any })
                      }
                      disabled={rejected && !isAdmin}
                    >
                      <MenuItem value="AADHAAR">Aadhaar</MenuItem>
                      <MenuItem value="PAN">PAN</MenuItem>
                      <MenuItem value="PASSPORT">Passport</MenuItem>
                      <MenuItem value="DRIVING_LICENSE">Driving License</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={8}>
                  <TextField
                    fullWidth
                    label="ID Number *"
                    value={this.state.idNumber}
                    onChange={e => this.setState({ idNumber: e.target.value })}
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("KYC Address")}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Address Line 1 *"
                    value={this.state.addressLine1}
                    onChange={e =>
                      this.setState({ addressLine1: e.target.value })
                    }
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Address Line 2"
                    value={this.state.addressLine2}
                    onChange={e =>
                      this.setState({ addressLine2: e.target.value })
                    }
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="City *"
                    value={this.state.city}
                    onChange={e => this.setState({ city: e.target.value })}
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="State *"
                    value={this.state.state}
                    onChange={e => this.setState({ state: e.target.value })}
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Postal Code *"
                    value={this.state.postalCode}
                    onChange={e =>
                      this.setState({ postalCode: e.target.value })
                    }
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Country *"
                    value={this.state.country}
                    onChange={e => this.setState({ country: e.target.value })}
                    disabled={rejected && !isAdmin}
                  />
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("Simulated Result")}
                </Grid>

                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={this.state.simulateVerified}
                        onChange={e =>
                          this.setState({
                            simulateVerified: e.target.checked
                          })
                        }
                        color="primary"
                        disabled={rejected && !isAdmin}
                      />
                    }
                    label={
                      this.state.simulateVerified
                        ? "Verified (Success)"
                        : "Failed (Reject)"
                    }
                  />
                </Grid>

                <Grid item xs={12}>
                  <Divider style={{ marginTop: 6, marginBottom: 14 }} />

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Button
                      variant="outlined"
                      disabled={
                        this.state.saving ||
                        this.state.completing ||
                        this.state.retrying
                      }
                      onClick={() => Router.push(`/applications/detail?id=${id}`)}
                    >
                      Cancel
                    </Button>

                    <Button
                      color="primary"
                      variant="contained"
                      disabled={
                        (rejected && !isAdmin) ||
                        this.state.saving ||
                        this.state.completing ||
                        this.state.retrying
                      }
                      onClick={this.submitKyc}
                      style={{ fontWeight: 900 }}
                    >
                      {this.state.saving ? "Submitting..." : "Submit KYC"}
                    </Button>

                    <Button
                      variant="contained"
                      disabled={
                        (rejected && !isAdmin) ||
                        this.state.saving ||
                        this.state.completing ||
                        this.state.retrying ||
                        !kyc ||
                        kyc?.status !== "SUBMITTED"
                      }
                      onClick={this.completeKyc}
                      style={{
                        fontWeight: 900,
                        background: "#111",
                        color: "white"
                      }}
                    >
                      {this.state.completing
                        ? "Completing..."
                        : "Complete (Simulate)"}
                    </Button>

                    {isAdmin && rejected && (
                      <Button
                        variant="contained"
                        disabled={
                          this.state.retrying ||
                          this.state.saving ||
                          this.state.completing
                        }
                        onClick={this.retryKycAdmin}
                        style={{
                          fontWeight: 900,
                          background: "#ff9800",
                          color: "#111"
                        }}
                      >
                        {this.state.retrying ? "Retrying..." : "Retry KYC (Admin Override)"}
                      </Button>
                    )}
                  </div>

                  {!kyc && (
                    <Typography style={{ marginTop: 10, color: "#777" }}>
                      Submit KYC first to enable completion.
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </>
          )}
        </Paper>

        {/* ✅ SNACKBAR POPUP FOR ALL ERRORS + SUCCESS */}
        <Snackbar
          open={this.state.snackbarOpen}
          autoHideDuration={2500}
          onClose={() => this.setState({ snackbarOpen: false })}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <SnackbarContent
            message={this.state.snackbarMsg}
            style={{
              fontWeight: 900,
              background:
                this.state.snackbarType === "success"
                  ? "#2e7d32"
                  : this.state.snackbarType === "warning"
                  ? "#ed6c02"
                  : "#d32f2f"
            }}
          />
        </Snackbar>
      </AppLayout>
    )
  }
}

export default withRole(withRouter(KycStep), ["USER", "UNDERWRITER", "ADMIN"])
