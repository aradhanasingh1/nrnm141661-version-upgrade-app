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

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  currentStage: StageType
  info?: any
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
}

class InfoStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    saving: false,
    error: null,
    app: null,

    // Address
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",

    // Personal
    dob: "",
    gender: "MALE",
    maritalStatus: "SINGLE",

    // Identity
    aadhaarNumber: "",
    panNumber: "",

    // Employment
    employmentStatus: "EMPLOYED",
    employerName: "",
    annualIncome: "",

    // Bank
    bankName: "",
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",

    // Nominee
    nomineeName: "",
    nomineeRelation: "",
    nomineeDob: "",

    snackbarOpen: false,
    snackbarMsg: ""
  }

  componentDidMount() {
    this.load()
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true, error: null })

    try {
      const res = await fetch(`/api/applications/${id}`)
      const data = await res.json()

      if (!res.ok) {
        this.setState({
          loading: false,
          error: data.message || "Failed to load application"
        })
        return
      }

      const app = data.application

      // If already has info, prefill fields
      const info = app?.info || {}

      this.setState({
        loading: false,
        app: app,

        // Address
        addressLine1: info.addressLine1 || "",
        addressLine2: info.addressLine2 || "",
        city: info.city || "",
        state: info.state || "",
        postalCode: info.postalCode || "",
        country: info.country || "India",

        // Personal
        dob: info.dob || "",
        gender: info.gender || "MALE",
        maritalStatus: info.maritalStatus || "SINGLE",

        // Identity
        aadhaarNumber: info.aadhaarNumber || "",
        panNumber: info.panNumber || "",

        // Employment
        employmentStatus: info.employmentStatus || "EMPLOYED",
        employerName: info.employerName || "",
        annualIncome:
          info.annualIncome !== undefined && info.annualIncome !== null
            ? String(info.annualIncome)
            : "",

        // Bank
        bankName: info.bankName || "",
        accountHolderName: info.accountHolderName || "",
        accountNumber: info.accountNumber || "",
        ifscCode: info.ifscCode || "",

        // Nominee
        nomineeName: info.nomineeName || "",
        nomineeRelation: info.nomineeRelation || "",
        nomineeDob: info.nomineeDob || ""
      })
    } catch (err) {
      this.setState({
        loading: false,
        error: "Network error"
      })
    }
  }

  showSnack = (msg: string) => {
    this.setState({ snackbarOpen: true, snackbarMsg: msg })
  }

  validate = () => {
    const s = this.state

    // Address
    if (!s.addressLine1.trim()) return "Address Line 1 is required"
    if (!s.city.trim()) return "City is required"
    if (!s.state.trim()) return "State is required"
    if (!s.postalCode.trim()) return "Postal Code is required"
    if (!s.country.trim()) return "Country is required"

    // Personal
    if (!s.dob.trim()) return "Date of Birth is required"

    // Identity
    if (!s.aadhaarNumber.trim()) return "Aadhaar Number is required"
    if (s.aadhaarNumber.trim().length !== 12)
      return "Aadhaar Number must be 12 digits"
    if (!/^\d+$/.test(s.aadhaarNumber.trim()))
      return "Aadhaar Number must contain only numbers"

    if (!s.panNumber.trim()) return "PAN Number is required"
    if (s.panNumber.trim().length !== 10) return "PAN Number must be 10 chars"

    // Employment
    const income = Number(s.annualIncome)
    if (isNaN(income) || income <= 0) return "Annual income must be > 0"

    if (s.employmentStatus === "EMPLOYED" && !s.employerName.trim()) {
      return "Employer Name is required for EMPLOYED"
    }

    // Bank
    if (!s.bankName.trim()) return "Bank Name is required"
    if (!s.accountHolderName.trim()) return "Account Holder Name is required"
    if (!s.accountNumber.trim()) return "Account Number is required"
    if (!s.ifscCode.trim()) return "IFSC Code is required"

    // Nominee
    if (!s.nomineeName.trim()) return "Nominee Name is required"
    if (!s.nomineeRelation.trim()) return "Nominee Relationship is required"
    if (!s.nomineeDob.trim()) return "Nominee DOB is required"

    return null
  }

  submit = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    const err = this.validate()
    if (err) return this.setState({ error: err })

    this.setState({ saving: true, error: null })

    try {
      const res = await fetch(`/api/applications/${id}/info`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Address
          addressLine1: this.state.addressLine1,
          addressLine2: this.state.addressLine2,
          city: this.state.city,
          state: this.state.state,
          postalCode: this.state.postalCode,
          country: this.state.country,

          // Personal
          dob: this.state.dob,
          gender: this.state.gender,
          maritalStatus: this.state.maritalStatus,

          // Identity
          aadhaarNumber: this.state.aadhaarNumber,
          panNumber: this.state.panNumber,

          // Employment
          employmentStatus: this.state.employmentStatus,
          employerName: this.state.employerName,
          annualIncome: Number(this.state.annualIncome),

          // Bank
          bankName: this.state.bankName,
          accountHolderName: this.state.accountHolderName,
          accountNumber: this.state.accountNumber,
          ifscCode: this.state.ifscCode,

          // Nominee
          nomineeName: this.state.nomineeName,
          nomineeRelation: this.state.nomineeRelation,
          nomineeDob: this.state.nomineeDob
        })
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({
          saving: false,
          error: data.message || "Submit failed"
        })
        return
      }

      this.setState({ saving: false })
      this.showSnack("Info saved successfully! Moving to KYC...")

      setTimeout(() => {
        Router.push(`/applications/kyc?id=${id}`)
      }, 900)
    } catch (err) {
      this.setState({
        saving: false,
        error: "Network error"
      })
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

  render() {
    const id = this.props.router?.query?.id
    const app = this.state.app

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
            Fill the required details to move to the <b>KYC</b> stage.
          </Typography>

          <Divider style={{ marginTop: 14, marginBottom: 18 }} />

          {this.state.loading && (
            <div style={{ padding: 20 }}>
              <CircularProgress />
            </div>
          )}

          {!this.state.loading && this.state.error && (
            <Typography style={{ color: "red", marginBottom: 12 }}>
              {this.state.error}
            </Typography>
          )}

          {!this.state.loading && app && (
            <>
              {/* Applicant Summary */}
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
                {/* ADDRESS */}
                <Grid item xs={12}>
                  {this.sectionTitle("Address Details")}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Address Line 1 *"
                    value={this.state.addressLine1}
                    onChange={e =>
                      this.setState({ addressLine1: e.target.value })
                    }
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
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="City *"
                    value={this.state.city}
                    onChange={e => this.setState({ city: e.target.value })}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="State *"
                    value={this.state.state}
                    onChange={e => this.setState({ state: e.target.value })}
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
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Country *"
                    value={this.state.country}
                    onChange={e => this.setState({ country: e.target.value })}
                  />
                </Grid>

                {/* PERSONAL */}
                <Grid item xs={12}>
                  {this.sectionTitle(
                    "Personal Details",
                    "Basic personal information for verification"
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Date of Birth *"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={this.state.dob}
                    onChange={e => this.setState({ dob: e.target.value })}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Gender *</InputLabel>
                    <Select
                      value={this.state.gender}
                      onChange={e =>
                        this.setState({ gender: e.target.value as any })
                      }
                    >
                      <MenuItem value="MALE">Male</MenuItem>
                      <MenuItem value="FEMALE">Female</MenuItem>
                      <MenuItem value="OTHER">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Marital Status *</InputLabel>
                    <Select
                      value={this.state.maritalStatus}
                      onChange={e =>
                        this.setState({
                          maritalStatus: e.target.value as any
                        })
                      }
                    >
                      <MenuItem value="SINGLE">Single</MenuItem>
                      <MenuItem value="MARRIED">Married</MenuItem>
                      <MenuItem value="DIVORCED">Divorced</MenuItem>
                      <MenuItem value="WIDOWED">Widowed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                {/* IDENTITY */}
                <Grid item xs={12}>
                  {this.sectionTitle(
                    "Identity Details",
                    "These are required before moving to KYC"
                  )}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Aadhaar Number *"
                    value={this.state.aadhaarNumber}
                    onChange={e =>
                      this.setState({
                        aadhaarNumber: e.target.value.replace(/\D/g, "")
                      })
                    }
                    inputProps={{ maxLength: 12 }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="PAN Number *"
                    value={this.state.panNumber}
                    onChange={e =>
                      this.setState({ panNumber: e.target.value.toUpperCase() })
                    }
                    inputProps={{ maxLength: 10 }}
                  />
                </Grid>

                {/* EMPLOYMENT */}
                <Grid item xs={12}>
                  {this.sectionTitle("Employment & Income")}
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Employment Status *</InputLabel>
                    <Select
                      value={this.state.employmentStatus}
                      onChange={e =>
                        this.setState({
                          employmentStatus: e.target.value as any
                        })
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
                    onChange={e =>
                      this.setState({ employerName: e.target.value })
                    }
                    helperText={
                      this.state.employmentStatus === "EMPLOYED"
                        ? "Required if Employed"
                        : ""
                    }
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Annual Income *"
                    value={this.state.annualIncome}
                    onChange={e =>
                      this.setState({ annualIncome: e.target.value })
                    }
                  />
                </Grid>

                {/* BANK */}
                <Grid item xs={12}>
                  {this.sectionTitle(
                    "Bank Details",
                    "Used for disbursement and verification"
                  )}
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Bank Name *"
                    value={this.state.bankName}
                    onChange={e => this.setState({ bankName: e.target.value })}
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
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Account Number *"
                    value={this.state.accountNumber}
                    onChange={e =>
                      this.setState({ accountNumber: e.target.value })
                    }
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
                  />
                </Grid>

                {/* NOMINEE */}
                <Grid item xs={12}>
                  {this.sectionTitle(
                    "Nominee Details",
                    "Required for account and insurance products"
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Nominee Name *"
                    value={this.state.nomineeName}
                    onChange={e =>
                      this.setState({ nomineeName: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Nominee Relationship *"
                    value={this.state.nomineeRelation}
                    onChange={e =>
                      this.setState({ nomineeRelation: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Nominee DOB *"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={this.state.nomineeDob}
                    onChange={e =>
                      this.setState({ nomineeDob: e.target.value })
                    }
                  />
                </Grid>

                {/* BUTTONS */}
                <Grid item xs={12}>
                  <Divider style={{ marginTop: 6, marginBottom: 14 }} />

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Button
                      variant="outlined"
                      disabled={this.state.saving}
                      onClick={() =>
                        Router.push(`/applications/detail?id=${id}`)
                      }
                    >
                      Cancel
                    </Button>

                    <Button
                      color="primary"
                      variant="contained"
                      disabled={this.state.saving}
                      onClick={this.submit}
                      style={{ fontWeight: 900 }}
                    >
                      {this.state.saving ? "Submitting..." : "Submit & Continue"}
                    </Button>
                  </div>
                </Grid>
              </Grid>
            </>
          )}
        </Paper>

        <Snackbar
          open={this.state.snackbarOpen}
          message={this.state.snackbarMsg}
          autoHideDuration={2500}
          onClose={() => this.setState({ snackbarOpen: false })}
        />
      </AppLayout>
    )
  }
}

export default withRole(withRouter(InfoStep), ["USER", "UNDERWRITER", "ADMIN"])
