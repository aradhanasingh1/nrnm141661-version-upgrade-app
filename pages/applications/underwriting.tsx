// @ts-nocheck
import React from "react";
import Router from "next/router";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Divider,
  TextField,
  Button,
  Chip,
  CircularProgress,
  ExpansionPanel,
  ExpansionPanelSummary,
  ExpansionPanelDetails,
  MenuItem,
  Snackbar,
} from "@material-ui/core";

import ExpandMoreIcon from "@material-ui/icons/ExpandMore";

class UnderwritingPage extends React.Component {
  state = {
    id: "",
    applicant: null,
    monthlyIncome: "",
    loanAmount: "",
    riskScore: "",
    decision: "",
    loading: false,
    snackbarOpen: false,
    snackbarMessage: "",
    redirectTo: null,
    guardChecked: false,
  };

  // ✅ Snackbar helpers
  showSnackbar = (message, redirectTo = null) => {
    this.setState({
      snackbarOpen: true,
      snackbarMessage: message,
      redirectTo: redirectTo,
    });
  };

  async componentDidMount() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get("id");

    if (!id || id.length !== 24) {
      this.setState({
        snackbarOpen: true,
        snackbarMessage: "Invalid application ID",
        redirectTo: "/applications",
        guardChecked: true,
      });
      return;
    }

    this.setState({ id, loading: true });

    try {
      const res = await fetch(`/api/applications?id=${id}`);
      const json = await res.json();

      const app = json.data; // ✅ FIX: extract the real application object

      if (!res.ok || !app) {
        this.setState({
          snackbarOpen: true,
          snackbarMessage: "Application not found",
          redirectTo: "/applications",
          guardChecked: true,
        });
        return;
      }

      // ✅ FIX: use app.currentStage instead of json.currentStage
      if (app.currentStage !== "Underwriting") {
        this.setState({
          snackbarOpen: true,
          snackbarMessage: "You must complete KYC before Underwriting.",
          redirectTo: `/applications/detail?id=${id}`,
          guardChecked: true,
        });
        return;
      }

      // ✅ FIX: use app.kycResult
      if (app.kycResult !== "Approved") {
        this.setState({
          snackbarOpen: true,
          snackbarMessage: "KYC is not approved. Cannot proceed.",
          redirectTo: `/applications/detail?id=${id}`,
          guardChecked: true,
        });
        return;
      }

      this.setState({
        applicant: app,
        guardChecked: true,
      });
    } catch (err) {
      this.setState({
        snackbarOpen: true,
        snackbarMessage: "Failed to load application",
        redirectTo: "/applications",
        guardChecked: true,
      });
    } finally {
      this.setState({ loading: false });
    }
  }

  handleSnackbarClose = () => {
    this.setState({ snackbarOpen: false }, () => {
      if (this.state.redirectTo) {
        Router.push(this.state.redirectTo);
      }
    });
  };
  fetchApplication = async (id) => {
    this.setState({ loading: true });
    try {
      const res = await fetch(`/api/applications?id=${id}`);
      const data = await res.json();
      this.setState({ applicant: data });
    } catch (err) {
      console.error(err);
    } finally {
      this.setState({ loading: false });
    }
  };

  calculateRisk = () => {
    let { monthlyIncome, loanAmount } = this.state;
    monthlyIncome = parseFloat(String(monthlyIncome).replace(/,/g, ""));
    loanAmount = parseFloat(String(loanAmount).replace(/,/g, ""));
    if (!monthlyIncome || !loanAmount) return;

    const ratio = loanAmount / monthlyIncome;
    let score = 0;
    if (ratio < 5) score = 80;
    else if (ratio < 8) score = 60;
    else score = 40;

    this.setState({ riskScore: score });
  };

  handleDecisionComplete = async () => {
    const { id, monthlyIncome, loanAmount, riskScore, decision } = this.state;

    if (!monthlyIncome || !loanAmount || !riskScore || !decision) {
      this.showSnackbar("Please complete all fields before continuing.");
      return;
    }

    this.setState({ loading: true });

    try {
      await fetch(`/api/applications/${id}/underwriting/start`, {
        method: "PUT",
      });

      await fetch(`/api/applications/${id}/underwriting/complete`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyIncome,
          loanAmount,
          riskScore,
          decision,
          stage: "Decision",
          status: "In Progress",
        }),
      });

      window.location.href = `/applications/detail?id=${id}`;
    } catch (err) {
      console.error(err);
      this.showSnackbar("Underwriting failed. Please try again.");
    } finally {
      this.setState({ loading: false });
    }
  };

  render() {
    const {
      applicant,
      riskScore,
      decision,
      loading,
      snackbarOpen,
      snackbarMessage,
      guardChecked,
    } = this.state;

    // 🔄 Still checking guard
    if (!guardChecked) {
      return (
        <DashboardLayout>
          <div style={{ padding: 40, textAlign: "center" }}>
            <CircularProgress />
          </div>
        </DashboardLayout>
      );
    }

    return (
      <DashboardLayout>
        <div style={{ padding: 30 }}>
          {/* ❗ If applicant is null (guard failed) */}
          {!applicant && (
            <Snackbar
              anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
              open={snackbarOpen}
              autoHideDuration={3000}
              onClose={this.handleSnackbarClose}
              message={snackbarMessage}
            />
          )}

          {/* ✅ Only render UI if applicant exists */}
          {applicant && (
            <Card>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  Underwriting Assessment
                </Typography>

                <Divider style={{ margin: "15px 0" }} />

                <Typography variant="subtitle1" gutterBottom>
                  Applicant Summary
                </Typography>

                <Grid container spacing={3} style={{ marginBottom: 25 }}>
                  <Grid item xs={6}>
                    <Typography>Name: {applicant.name}</Typography>
                    <Typography>Email: {applicant.email}</Typography>
                  </Grid>

                  <Grid item xs={6}>
                    <Typography>
                      Stage:{" "}
                      <Chip label={applicant.currentStage} color="primary" />
                    </Typography>

                    <Typography>
                      Status:{" "}
                      <Chip
                        label={applicant.currentStatus}
                        color={
                          applicant.currentStatus === "Approved"
                            ? "primary"
                            : applicant.currentStatus === "Rejected"
                              ? "secondary"
                              : "default"
                        }
                      />
                    </Typography>
                  </Grid>
                </Grid>

                <Divider style={{ margin: "20px 0" }} />

                <ExpansionPanel>
                  <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography>Underwriting Inputs</Typography>
                  </ExpansionPanelSummary>

                  <ExpansionPanelDetails>
                    <Grid container spacing={4}>
                      <Grid item xs={6}>
                        <TextField
                          label="Monthly Income"
                          type="number"
                          fullWidth
                          onChange={(e) =>
                            this.setState({ monthlyIncome: e.target.value })
                          }
                        />
                      </Grid>

                      <Grid item xs={6}>
                        <TextField
                          label="Loan Amount Requested"
                          type="number"
                          fullWidth
                          onChange={(e) =>
                            this.setState({ loanAmount: e.target.value })
                          }
                        />
                      </Grid>

                      <Grid item xs={12}>
                        <Button
                          variant="outlined"
                          color="primary"
                          onClick={this.calculateRisk}
                        >
                          Calculate Risk Score
                        </Button>
                      </Grid>

                      {riskScore && (
                        <Grid item xs={12}>
                          <Chip
                            label={`Risk Score: ${riskScore}`}
                            color={
                              riskScore >= 70
                                ? "primary"
                                : riskScore >= 50
                                  ? "default"
                                  : "secondary"
                            }
                          />
                        </Grid>
                      )}
                    </Grid>
                  </ExpansionPanelDetails>
                </ExpansionPanel>

                <Divider style={{ margin: "20px 0" }} />

                <Typography variant="subtitle1" gutterBottom>
                  Decision
                </Typography>

                <TextField
                  select
                  fullWidth
                  label="Select Decision"
                  value={decision}
                  onChange={(e) => this.setState({ decision: e.target.value })}
                  style={{ marginBottom: 20 }}
                >
                  <MenuItem value="Approved">Approve</MenuItem>
                  <MenuItem value="Rejected">Reject</MenuItem>
                </TextField>

                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <Button
                    variant="outlined"
                    onClick={() =>
                      Router.push(`/applications/detail?id=${this.state.id}`)
                    }
                  >
                    Back
                  </Button>

                  <Button
                    variant="contained"
                    color="primary"
                    onClick={this.handleDecisionComplete}
                    disabled={!decision || !riskScore || loading}
                  >
                    {loading ? (
                      <CircularProgress size={24} />
                    ) : (
                      "Save & Continue"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ✅ Snackbar always mounted */}
          <Snackbar
            anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            open={snackbarOpen}
            autoHideDuration={3000}
            onClose={this.handleSnackbarClose}
            message={snackbarMessage}
          />
        </div>
      </DashboardLayout>
    );
  }
}

export default UnderwritingPage;
