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
  };

  componentDidMount() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get("id");
    if (id) {
      this.setState({ id }, async () => {
        try {
          // Just fetch applicant, DO NOT start underwriting yet
          const res = await fetch(`/api/applications?id=${id}`);
          const data = await res.json();
          this.setState({ applicant: data });
        } catch (err) {
          console.error(err);
        }
      });
    }
  }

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
      alert("Please complete all fields before continuing.");
      return;
    }

    this.setState({ loading: true });
    try {
      // Start underwriting here
      await fetch(`/api/applications/${id}/underwriting/start`, {
        method: "PUT",
      });

      // Then complete underwriting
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
    } finally {
      this.setState({ loading: false });
    }
  };

  render() {
    const { applicant, riskScore, decision, loading } = this.state;
    if (!applicant) return loading ? <CircularProgress /> : null;

    return (
      <DashboardLayout>
        <div style={{ padding: 30 }}>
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

              {/* Underwriting Inputs */}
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

              <div style={{ display: "flex", justifyContent: "space-between" }}>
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
                  {loading ? <CircularProgress size={24} /> : "Save & Continue"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
}

export default UnderwritingPage;
