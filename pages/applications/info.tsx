// @ts-nocheck
import React from "react";
import Router from "next/router";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  Grid,
  Button,
  MenuItem,
  Divider,
  Snackbar,
} from "@material-ui/core";

class InfoPage extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      id: "",

      // Personal
      firstName: "",
      lastName: "",
      dob: "",
      gender: "",

      // Contact
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      pincode: "",

      // Employment
      employmentType: "",
      monthlyIncome: "",

      // KYC
      aadharNumber: "",
      panNumber: "",

      // Bank
      bankName: "",
      accountNumber: "",
      ifscCode: "",

      openSnack: false,
      errors: {},
    };
  }

  componentDidMount() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get("id") || "";
    this.setState({ id });
  }

  validate = () => {
    const errors = {};
    if (!this.state.firstName) errors.firstName = "Required";
    if (!this.state.email) errors.email = "Required";
    if (!this.state.phone) errors.phone = "Required";
    if (!this.state.aadharNumber) errors.aadharNumber = "Required";
    if (!this.state.panNumber) errors.panNumber = "Required";
    if (!this.state.bankName) errors.bankName = "Required";
    this.setState({ errors });
    return Object.keys(errors).length === 0;
  };

  handleSubmit = async () => {
    if (!this.validate()) return;

    const { id } = this.state;

    try {
      await fetch(`/api/applications/${id}/info`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(this.state),
      });

      this.setState({ openSnack: true });

      setTimeout(() => {
        Router.push("/applications/detail?id=" + id);
      }, 1500);
    } catch (err) {
      console.error(err);
      alert("Error saving data");
    }
  };

  handleCancel = () => {
    Router.push("/applications/detail?id=" + this.state.id);
  };

  renderSectionTitle = (title) => (
    <Grid item xs={12}>
      <Typography variant="headline" style={{ marginTop: 20 }}>
        {title}
      </Typography>
      <Divider style={{ margin: "10px 0 20px 0" }} />
    </Grid>
  );

  render() {
    return (
      <DashboardLayout>
        <div style={{ padding: 30 }}>
          <Card>
            <CardContent>
              <Typography variant="headline" gutterBottom>
                Application Information
              </Typography>

              <Grid container spacing={24}>
                {/* PERSONAL INFO */}
                {this.renderSectionTitle("Personal Information")}

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="First Name"
                    error={!!this.state.errors.firstName}
                    helperText={this.state.errors.firstName}
                    onChange={(e) =>
                      this.setState({ firstName: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Last Name"
                    onChange={(e) =>
                      this.setState({ lastName: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={6}>
                  <TextField
                    type="date"
                    fullWidth
                    label="Date of Birth"
                    InputLabelProps={{ shrink: true }}
                    onChange={(e) => this.setState({ dob: e.target.value })}
                  />
                </Grid>

                <Grid item xs={6}>
                  <TextField
                    select
                    fullWidth
                    label="Gender"
                    value={this.state.gender}
                    onChange={(e) => this.setState({ gender: e.target.value })}
                  >
                    <MenuItem value="Male">Male</MenuItem>
                    <MenuItem value="Female">Female</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </TextField>
                </Grid>

                {/* CONTACT INFO */}
                {this.renderSectionTitle("Contact Information")}

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Email"
                    error={!!this.state.errors.email}
                    helperText={this.state.errors.email}
                    onChange={(e) => this.setState({ email: e.target.value })}
                  />
                </Grid>

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Phone Number"
                    error={!!this.state.errors.phone}
                    helperText={this.state.errors.phone}
                    onChange={(e) => this.setState({ phone: e.target.value })}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Address"
                    onChange={(e) => this.setState({ address: e.target.value })}
                  />
                </Grid>

                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    label="City"
                    onChange={(e) => this.setState({ city: e.target.value })}
                  />
                </Grid>

                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    label="State"
                    onChange={(e) => this.setState({ state: e.target.value })}
                  />
                </Grid>

                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    label="Pincode"
                    onChange={(e) => this.setState({ pincode: e.target.value })}
                  />
                </Grid>

                {/* EMPLOYMENT */}
                {this.renderSectionTitle("Employment & Income")}

                <Grid item xs={6}>
                  <TextField
                    select
                    label="Employment Type"
                    value={this.state.employmentType}
                    onChange={(e) =>
                      this.setState({ employmentType: e.target.value })
                    }
                  >
                    <MenuItem value="Salaried">Salaried</MenuItem>
                    <MenuItem value="Self Employed">Self Employed</MenuItem>
                    <MenuItem value="Business">Business</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Monthly Income"
                    onChange={(e) =>
                      this.setState({ monthlyIncome: e.target.value })
                    }
                  />
                </Grid>

                {/* KYC */}
                {this.renderSectionTitle("KYC Details")}

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Aadhar Number"
                    error={!!this.state.errors.aadharNumber}
                    helperText={this.state.errors.aadharNumber}
                    onChange={(e) =>
                      this.setState({ aadharNumber: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="PAN Number"
                    error={!!this.state.errors.panNumber}
                    helperText={this.state.errors.panNumber}
                    onChange={(e) =>
                      this.setState({ panNumber: e.target.value })
                    }
                  />
                </Grid>

                {/* BANK */}
                {this.renderSectionTitle("Bank Details")}

                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    label="Bank Name"
                    error={!!this.state.errors.bankName}
                    helperText={this.state.errors.bankName}
                    onChange={(e) =>
                      this.setState({ bankName: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    label="Account Number"
                    onChange={(e) =>
                      this.setState({ accountNumber: e.target.value })
                    }
                  />
                </Grid>

                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    label="IFSC Code"
                    onChange={(e) =>
                      this.setState({ ifscCode: e.target.value })
                    }
                  />
                </Grid>

                {/* BUTTONS */}
                <Grid item xs={12} style={{ marginTop: 30 }}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <Button
                      variant="outlined"
                      color="secondary"
                      onClick={this.handleCancel}
                    >
                      Cancel
                    </Button>

                    <Button
                      variant="contained"
                      color="primary"
                      onClick={this.handleSubmit}
                    >
                      Save & Continue
                    </Button>
                  </div>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
          <Snackbar
            open={this.state.openSnack}
            autoHideDuration={2000}
            onClose={() => this.setState({ openSnack: false })}
          >
            <>Information saved successfully!</>
          </Snackbar>
        </div>
      </DashboardLayout>
    );
  }
}

export default InfoPage;
