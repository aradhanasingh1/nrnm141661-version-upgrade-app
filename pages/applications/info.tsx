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

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  currentStage: StageType
  currentStatus?: string
  info?: any
  kyc?: any
}

interface State {
  loading: boolean
  saving: boolean
  error: string | null
  app: AppDoc | null

  // Address
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string

  // Personal
  dob: string
  gender: "MALE" | "FEMALE" | "OTHER"
  maritalStatus: "SINGLE" | "MARRIED" | "DIVORCED" | "WIDOWED"

  // Identity
  aadhaarNumber: string
  panNumber: string

  // Employment
  employmentStatus: "EMPLOYED" | "SELF_EMPLOYED" | "STUDENT" | "UNEMPLOYED"
  employerName: string
  annualIncome: string

  // Bank
  bankName: string
  accountHolderName: string
  accountNumber: string
  ifscCode: string

  // Nominee
  nomineeName: string
  nomineeRelation: string
  nomineeDob: string

  snackbarOpen: boolean
  snackbarMsg: string
  snackbarType: "SUCCESS" | "ERROR"
}

const maskAadhaar = (v: string) => {
  const clean = (v || "").replace(/\D/g, "")
  if (clean.length < 4) return "************"
  return "********" + clean.slice(-4)
}

const maskPan = (v: string) => {
  const clean = (v || "").trim().toUpperCase()
  if (clean.length < 4) return "**********"
  return "******" + clean.slice(-4)
}

class InfoStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    saving: false,
    error: null,
    app: null,

    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",

    dob: "",
    gender: "MALE",
    maritalStatus: "SINGLE",

    aadhaarNumber: "",
    panNumber: "",

    employmentStatus: "EMPLOYED",
    employerName: "",
    annualIncome: "",

    bankName: "",
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",

    nomineeName: "",
    nomineeRelation: "",
    nomineeDob: "",

    snackbarOpen: false,
    snackbarMsg: "",
    snackbarType: "SUCCESS"
  }

  componentDidMount() {
    this.load()
  }

  showSnack = (msg: string, type: "SUCCESS" | "ERROR" = "SUCCESS") => {
    this.setState({
      snackbarOpen: true,
      snackbarMsg: msg,
      snackbarType: type
    })
  }

  closeSnack = () => {
    this.setState({ snackbarOpen: false })
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true, error: null })

    try {
      const res = await fetch(`/api/applications/${id}`)
      const data = await res.json()

      if (!res.ok) {
        const msg = data.message || "Failed to load application"
        this.setState({ loading: false, error: msg })
        this.showSnack(msg, "ERROR")
        return
      }

      const app = data.application
      const info = app?.info || {}

      // ✅ Day 8 - hard stage block
      if (app?.currentStage !== "INFO") {
        const msg = `Stage mismatch: This application is currently in "${app.currentStage}" stage. Info step is not allowed now.`
        this.setState({
          loading: false,
          app,
          error: msg,

          addressLine1: info.addressLine1 || "",
          addressLine2: info.addressLine2 || "",
          city: info.city || "",
          state: info.state || "",
          postalCode: info.postalCode || "",
          country: info.country || "India",

          dob: info.dob || "",
          gender: info.gender || "MALE",
          maritalStatus: info.maritalStatus || "SINGLE",

          aadhaarNumber: info.aadhaarNumber || "",
          panNumber: info.panNumber || "",

          employmentStatus: info.employmentStatus || "EMPLOYED",
          employerName: info.employerName || "",
          annualIncome:
            info.annualIncome !== undefined && info.annualIncome !== null
              ? String(info.annualIncome)
              : "",

          bankName: info.bankName || "",
          accountHolderName: info.accountHolderName || "",
          accountNumber: info.accountNumber || "",
          ifscCode: info.ifscCode || "",

          nomineeName: info.nomineeName || "",
          nomineeRelation: info.nomineeRelation || "",
          nomineeDob: info.nomineeDob || ""
        })

        this.showSnack(msg, "ERROR")
        return
      }

      this.setState({
        loading: false,
        app,
        error: null,

        addressLine1: info.addressLine1 || "",
        addressLine2: info.addressLine2 || "",
        city: info.city || "",
        state: info.state || "",
        postalCode: info.postalCode || "",
        country: info.country || "India",

        dob: info.dob || "",
        gender: info.gender || "MALE",
        maritalStatus: info.maritalStatus || "SINGLE",

        aadhaarNumber: info.aadhaarNumber || "",
        panNumber: info.panNumber || "",

        employmentStatus: info.employmentStatus || "EMPLOYED",
        employerName: info.employerName || "",
        annualIncome:
          info.annualIncome !== undefined && info.annualIncome !== null
            ? String(info.annualIncome)
            : "",

        bankName: info.bankName || "",
        accountHolderName: info.accountHolderName || "",
        accountNumber: info.accountNumber || "",
        ifscCode: info.ifscCode || "",

        nomineeName: info.nomineeName || "",
        nomineeRelation: info.nomineeRelation || "",
        nomineeDob: info.nomineeDob || ""
      })
    } catch (err) {
      const msg = "Network error"
      this.setState({ loading: false, error: msg })
      this.showSnack(msg, "ERROR")
    }
  }

  validate = () => {
    const s = this.state

    if (!s.addressLine1.trim()) return "Address Line 1 is required"
    if (!s.city.trim()) return "City is required"
    if (!s.state.trim()) return "State is required"
    if (!s.postalCode.trim()) return "Postal Code is required"
    if (!s.country.trim()) return "Country is required"

    if (!s.dob.trim()) return "Date of Birth is required"

    if (!s.aadhaarNumber.trim()) return "Aadhaar Number is required"
    if (s.aadhaarNumber.trim().length !== 12) return "Aadhaar must be 12 digits"
    if (!/^\d+$/.test(s.aadhaarNumber.trim()))
      return "Aadhaar must contain only numbers"

    if (!s.panNumber.trim()) return "PAN Number is required"
    if (s.panNumber.trim().length !== 10) return "PAN must be 10 chars"

    const income = Number(s.annualIncome)
    if (isNaN(income) || income <= 0) return "Annual income must be > 0"

    if (s.employmentStatus === "EMPLOYED" && !s.employerName.trim()) {
      return "Employer Name is required for EMPLOYED"
    }

    if (!s.bankName.trim()) return "Bank Name is required"
    if (!s.accountHolderName.trim()) return "Account Holder Name is required"
    if (!s.accountNumber.trim()) return "Account Number is required"
    if (!s.ifscCode.trim()) return "IFSC Code is required"

    if (!s.nomineeName.trim()) return "Nominee Name is required"
    if (!s.nomineeRelation.trim()) return "Nominee Relationship is required"
    if (!s.nomineeDob.trim()) return "Nominee DOB is required"

    return null
  }

  submit = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    // ✅ Day 8 - block submit if stage mismatch already shown
    if (
      this.state.error &&
      this.state.error.toLowerCase().includes("stage mismatch")
    ) {
      this.showSnack("You can't submit in wrong stage.", "ERROR")
      return
    }

    const err = this.validate()
    if (err) {
      this.setState({ error: err })
      this.showSnack(err, "ERROR")
      return
    }

    this.setState({ saving: true, error: null })

    try {
      const res = await fetch(`/api/applications/${id}/info`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addressLine1: this.state.addressLine1,
          addressLine2: this.state.addressLine2,
          city: this.state.city,
          state: this.state.state,
          postalCode: this.state.postalCode,
          country: this.state.country,

          dob: this.state.dob,
          gender: this.state.gender,
          maritalStatus: this.state.maritalStatus,

          aadhaarNumber: this.state.aadhaarNumber,
          panNumber: this.state.panNumber,

          employmentStatus: this.state.employmentStatus,
          employerName: this.state.employerName,
          annualIncome: Number(this.state.annualIncome),

          bankName: this.state.bankName,
          accountHolderName: this.state.accountHolderName,
          accountNumber: this.state.accountNumber,
          ifscCode: this.state.ifscCode,

          nomineeName: this.state.nomineeName,
          nomineeRelation: this.state.nomineeRelation,
          nomineeDob: this.state.nomineeDob
        })
      })

      const data = await res.json()

      if (!res.ok) {
        const msg =
          data?.errorCode === "STAGE_MISMATCH"
            ? `Stage mismatch: expected "${data.expectedStage}", but current is "${data.currentStage}".`
            : data.message || "Submit failed"

        this.setState({ saving: false, error: msg })
        this.showSnack(msg, "ERROR")
        return
      }

      this.setState({ saving: false })
      this.showSnack("Info saved successfully! Moving to KYC...", "SUCCESS")

      setTimeout(() => {
        Router.push(`/applications/kyc?id=${id}`)
      }, 900)
    } catch (err) {
      const msg = "Network error"
      this.setState({ saving: false, error: msg })
      this.showSnack(msg, "ERROR")
    }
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

  renderStageMismatchBox = (msg: string) => {
    return (
      <Paper
        style={{
          padding: 14,
          borderRadius: 12,
          marginBottom: 16,
          background: "rgba(245,158,11,0.12)",
          border: "1px solid rgba(245,158,11,0.35)"
        }}
      >
        <Typography style={{ fontWeight: 1000, color: "#92400e" }}>
          Action not allowed
        </Typography>
        <Typography style={{ marginTop: 6, color: "#78350f" }}>{msg}</Typography>

        <div style={{ marginTop: 14 }}>
          <Button
            variant="outlined"
            onClick={() =>
              Router.push(
                `/applications/detail?id=${this.props.router?.query?.id}`
              )
            }
          >
            Go Back to Application
          </Button>
        </div>
      </Paper>
    )
  }

  render() {
    const id = this.props.router?.query?.id
    const app = this.state.app
    const kyc = app?.kyc

    const infoLocked = kyc?.status === "SUBMITTED" || kyc?.status === "COMPLETED"

    const stageMismatch =
      !!this.state.error &&
      this.state.error.toLowerCase().includes("stage mismatch")

    // ✅ Day 8 - full disable if mismatch
    const formDisabled = infoLocked || stageMismatch || this.state.saving

    return (
      <AppLayout title="Info Collection">
        <Button onClick={() => Router.push(`/applications/detail?id=${id}`)}>
          ← Back to Detail
        </Button>

        <Paper style={{ padding: 20, marginTop: 16, borderRadius: 14 }}>
          <Typography style={{ fontWeight: 900, fontSize: 18 }}>
            Info Collection (Day 4)
          </Typography>

          <Typography style={{ marginTop: 8, color: "#666" }}>
            Fill details to move to the <b>KYC</b> stage.
          </Typography>

          {infoLocked && (
            <Typography style={{ marginTop: 10, color: "#b26a00", fontWeight: 700 }}>
              INFO is locked because KYC was already submitted.
            </Typography>
          )}

          <Divider style={{ marginTop: 14, marginBottom: 18 }} />

          {this.state.loading && (
            <div style={{ padding: 20 }}>
              <CircularProgress />
            </div>
          )}

          {/* ✅ Day 8 - stage mismatch UI */}
          {!this.state.loading &&
            stageMismatch &&
            this.renderStageMismatchBox(this.state.error as string)}

          {!this.state.loading && app && !stageMismatch && (
            <>
              <Paper
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "#f7f9fc",
                  border: "1px solid #eef2f7",
                  marginBottom: 18
                }}
              >
                <Typography style={{ fontWeight: 800 }}>
                  Applicant: {app.firstName} {app.lastName}
                </Typography>
                <Typography style={{ color: "#666", marginTop: 4 }}>
                  Email: {app.email}
                </Typography>
                <Typography style={{ color: "#666", marginTop: 4 }}>
                  Phone: {app.phone}
                </Typography>
              </Paper>

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  {this.sectionTitle("Address Details")}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Address Line 1 *"
                    value={this.state.addressLine1}
                    onChange={e => this.setState({ addressLine1: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Address Line 2"
                    value={this.state.addressLine2}
                    onChange={e => this.setState({ addressLine2: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="City *"
                    value={this.state.city}
                    onChange={e => this.setState({ city: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="State *"
                    value={this.state.state}
                    onChange={e => this.setState({ state: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Postal Code *"
                    value={this.state.postalCode}
                    onChange={e => this.setState({ postalCode: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Country *"
                    value={this.state.country}
                    onChange={e => this.setState({ country: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("Personal Details")}
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Date of Birth *"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={this.state.dob}
                    onChange={e => this.setState({ dob: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth disabled={formDisabled}>
                    <InputLabel>Gender *</InputLabel>
                    <Select
                      value={this.state.gender}
                      onChange={e => this.setState({ gender: e.target.value as any })}
                    >
                      <MenuItem value="MALE">Male</MenuItem>
                      <MenuItem value="FEMALE">Female</MenuItem>
                      <MenuItem value="OTHER">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth disabled={formDisabled}>
                    <InputLabel>Marital Status *</InputLabel>
                    <Select
                      value={this.state.maritalStatus}
                      onChange={e =>
                        this.setState({ maritalStatus: e.target.value as any })
                      }
                    >
                      <MenuItem value="SINGLE">Single</MenuItem>
                      <MenuItem value="MARRIED">Married</MenuItem>
                      <MenuItem value="DIVORCED">Divorced</MenuItem>
                      <MenuItem value="WIDOWED">Widowed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("Identity Details")}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Aadhaar Number *"
                    value={
                      infoLocked
                        ? maskAadhaar(this.state.aadhaarNumber)
                        : this.state.aadhaarNumber
                    }
                    onChange={e =>
                      this.setState({
                        aadhaarNumber: e.target.value.replace(/\D/g, "")
                      })
                    }
                    inputProps={{ maxLength: 12 }}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="PAN Number *"
                    value={infoLocked ? maskPan(this.state.panNumber) : this.state.panNumber}
                    onChange={e => this.setState({ panNumber: e.target.value.toUpperCase() })}
                    inputProps={{ maxLength: 10 }}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("Employment & Income")}
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth disabled={formDisabled}>
                    <InputLabel>Employment Status *</InputLabel>
                    <Select
                      value={this.state.employmentStatus}
                      onChange={e =>
                        this.setState({ employmentStatus: e.target.value as any })
                      }
                    >
                      <MenuItem value="EMPLOYED">Employed</MenuItem>
                      <MenuItem value="SELF_EMPLOYED">Self Employed</MenuItem>
                      <MenuItem value="STUDENT">Student</MenuItem>
                      <MenuItem value="UNEMPLOYED">Unemployed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Employer Name"
                    value={this.state.employerName}
                    onChange={e => this.setState({ employerName: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Annual Income *"
                    value={this.state.annualIncome}
                    onChange={e => this.setState({ annualIncome: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("Bank Details")}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Bank Name *"
                    value={this.state.bankName}
                    onChange={e => this.setState({ bankName: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Account Holder Name *"
                    value={this.state.accountHolderName}
                    onChange={e =>
                      this.setState({ accountHolderName: e.target.value })
                    }
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Account Number *"
                    value={this.state.accountNumber}
                    onChange={e => this.setState({ accountNumber: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="IFSC Code *"
                    value={this.state.ifscCode}
                    onChange={e =>
                      this.setState({ ifscCode: e.target.value.toUpperCase() })
                    }
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12}>
                  {this.sectionTitle("Nominee Details")}
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Nominee Name *"
                    value={this.state.nomineeName}
                    onChange={e => this.setState({ nomineeName: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Nominee Relationship *"
                    value={this.state.nomineeRelation}
                    onChange={e => this.setState({ nomineeRelation: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Nominee DOB *"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={this.state.nomineeDob}
                    onChange={e => this.setState({ nomineeDob: e.target.value })}
                    disabled={formDisabled}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Divider style={{ marginTop: 6, marginBottom: 14 }} />

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Button
                      variant="outlined"
                      onClick={() => Router.push(`/applications/detail?id=${id}`)}
                    >
                      Back
                    </Button>

                    {!infoLocked && (
                      <Button
                        color="primary"
                        variant="contained"
                        disabled={this.state.saving || stageMismatch}
                        onClick={this.submit}
                        style={{ fontWeight: 900 }}
                      >
                        {this.state.saving ? "Submitting..." : "Submit & Continue"}
                      </Button>
                    )}
                  </div>

                  {infoLocked && (
                    <Typography style={{ marginTop: 10, color: "#777" }}>
                      This step is read-only because KYC is already submitted.
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </>
          )}
        </Paper>

        {/* ✅ RIGHT TOP POP */}
        <Snackbar
          open={this.state.snackbarOpen}
          autoHideDuration={2600}
          onClose={this.closeSnack}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <SnackbarContent
            style={{
              background:
                this.state.snackbarType === "SUCCESS" ? "#16a34a" : "#dc2626",
              fontWeight: 800
            }}
            message={this.state.snackbarMsg}
          />
        </Snackbar>
      </AppLayout>
    )
  }
}

export default withRole(withRouter(InfoStep), ["USER", "UNDERWRITER", "ADMIN"])
