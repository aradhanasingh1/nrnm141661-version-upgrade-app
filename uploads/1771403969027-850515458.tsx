// @ts-nocheck
import React, { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Button,
  CircularProgress,
  Grid,
  Divider,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@material-ui/core";

const steps = ["Info", "KYC", "Underwriting", "Decision"];

export default function ApplicationDetail() {
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState(null);

  const [decisionReason, setDecisionReason] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [actionType, setActionType] = useState(null); // Approve | Reject
  const [loadingDecision, setLoadingDecision] = useState(false);

  // Get ID from URL
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setId(params.get("id"));
    }
  }, []);

  // Fetch application
  useEffect(() => {
    if (id) {
      fetch("/api/applications?id=" + id)
        .then((res) => res.json())
        .then((data) => {
          setApp(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  const role =
    typeof window !== "undefined" ? localStorage.getItem("role") : null;
  const isAdmin = role && role.toLowerCase() === "admin";
  const activeStep = steps.indexOf((app && app.currentStage) || "");

  const handleOpenDialog = (type) => {
    if (!decisionReason.trim()) {
      alert("Please enter a reason before proceeding.");
      return;
    }
    setActionType(type);
    setOpenDialog(true);
  };

  const handleConfirmDecision = async () => {
    if (!actionType) return;
    setLoadingDecision(true);

    let apiPath = "";
    if (app.currentStage === "KYC") {
      apiPath = `/api/applications/${app._id}/kyc/${actionType.toLowerCase()}`;
    } else if (app.currentStage === "Decision") {
      apiPath = `/api/applications/${app._id}/decision/${actionType.toLowerCase()}`;
    }

    const res = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: decisionReason }),
    });

    const data = await res.json();
    setLoadingDecision(false);
    setOpenDialog(false);
    alert(data.message || `${actionType} successful`);
    window.location.reload();
  };

  if (loading)
    return (
      <DashboardLayout>
        <CircularProgress style={{ padding: 30 }} />
      </DashboardLayout>
    );

  if (!app)
    return (
      <DashboardLayout>
        <Typography color="error" style={{ padding: 20 }}>
          Application not found
        </Typography>
      </DashboardLayout>
    );

  return (
    <DashboardLayout>
      <div style={{ padding: 30 }}>
        {/* Header */}
        <Card style={{ marginBottom: 30 }}>
          <CardContent>
            <Typography variant="h5">{app.name}</Typography>
            <div style={{ marginTop: 15 }}>
              <Chip
                label={`Stage: ${app.currentStage}`}
                color="primary"
                style={{ marginRight: 10 }}
              />
              <Chip label={`Status: ${app.currentStatus}`} color="secondary" />
            </div>
          </CardContent>
        </Card>

        {/* Application Info */}
        <Card style={{ marginBottom: 30 }}>
          <CardContent>
            <Typography variant="h6">Application Information</Typography>
            <Divider style={{ marginBottom: 20 }} />
            <Grid container spacing={3}>
              <Grid item xs={6}>
                <Typography>
                  <strong>Email:</strong> {app.email}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography>
                  <strong>Phone:</strong> {app.phone}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography>
                  <strong>Education:</strong> {app.education}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography>
                  <strong>Address:</strong> {app.address}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* KYC Details */}
        {app.kycDetails && (
          <Card style={{ marginBottom: 30 }}>
            <CardContent>
              <Typography variant="h6">KYC Details</Typography>
              <Divider style={{ marginBottom: 20 }} />
              <Grid container spacing={3}>
                <Grid item xs={6}>
                  <Typography>
                    <strong>Stage:</strong> KYC
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography>
                    <strong>Status:</strong>{" "}
                    <Chip
                      label={app.kycStatus || "In Progress"}
                      color={
                        app.kycStatus === "Approved"
                          ? "primary"
                          : app.kycStatus === "Rejected"
                            ? "secondary"
                            : "default"
                      }
                    />
                  </Typography>
                </Grid>
                {app.kycDetails.idType && (
                  <Grid item xs={6}>
                    <Typography>
                      <strong>ID Type:</strong> {app.kycDetails.idType}
                    </Typography>
                  </Grid>
                )}
                {app.kycDetails.idNumber && (
                  <Grid item xs={6}>
                    <Typography>
                      <strong>ID Number:</strong> {app.kycDetails.idNumber}
                    </Typography>
                  </Grid>
                )}
                {app.kycDetails.address && (
                  <Grid item xs={12}>
                    <Typography>
                      <strong>Address:</strong> {app.kycDetails.address}
                    </Typography>
                  </Grid>
                )}
                {app.kycDetails.document && (
                  <Grid item xs={12}>
                    <Typography>
                      <strong>Document:</strong>{" "}
                      <a
                        href={`/uploads/${app.kycDetails.document.filename}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View
                      </a>
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </CardContent>
          </Card>
        )}

        {/* Underwriting Details */}
        {app.underwriting && (
          <Card style={{ marginBottom: 30 }}>
            <CardContent>
              <Typography variant="h6">Underwriting Details</Typography>
              <Divider style={{ marginBottom: 16 }} />
              <Grid container spacing={3}>
                <Grid item xs={6}>
                  <Typography>
                    <strong>Monthly Income:</strong>{" "}
                    {app.underwriting.monthlyIncome}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography>
                    <strong>Loan Amount:</strong> {app.underwriting.loanAmount}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography>
                    <strong>Risk Score:</strong>{" "}
                    <Chip
                      label={app.underwriting.riskScore}
                      style={{
                        backgroundColor:
                          app.underwriting.riskScore < 50
                            ? "#f44336"
                            : "#4caf50",
                        color: "#fff",
                        fontWeight: "bold",
                      }}
                    />
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography>
                    <strong>Decision:</strong> {app.underwriting.decision}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}

        {/* Stepper */}
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* Buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 40,
            gap: 20,
          }}
        >
          <Button variant="outlined" onClick={() => window.history.back()}>
            Back
          </Button>

          <div style={{ flex: 1 }}>
            {/* Admin Approve/Reject for KYC or Decision */}
            {isAdmin &&
              (app.currentStage === "KYC" || app.currentStage === "Decision") &&
              app.currentStatus === "In Progress" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    minWidth: 300,
                  }}
                >
                  {app.currentStage === "Decision" && (
                    <Typography>
                      Risk Score:{" "}
                      <Chip
                        label={app.underwriting.riskScore}
                        style={{
                          backgroundColor:
                            app.underwriting.riskScore < 50
                              ? "#f44336"
                              : "#4caf50",
                          color: "#fff",
                          fontWeight: "bold",
                        }}
                      />
                    </Typography>
                  )}
                  <TextField
                    label="Reason"
                    multiline
                    rows={3}
                    variant="outlined"
                    fullWidth
                    value={decisionReason}
                    onChange={(e) => setDecisionReason(e.target.value)}
                    placeholder="Enter reason here..."
                  />
                  <div style={{ display: "flex", gap: 10 }}>
                    <Button
                      variant="contained"
                      color="primary"
                      disabled={!decisionReason.trim() || loadingDecision}
                      onClick={() => handleOpenDialog("Approve")}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="contained"
                      color="secondary"
                      disabled={!decisionReason.trim() || loadingDecision}
                      onClick={() => handleOpenDialog("Reject")}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              )}

            {/* Non-admin continue button */}
            {!isAdmin && app.currentStage !== "Decision" && (
              <Button
                variant="contained"
                color="primary"
                onClick={() => {
                  let nextPage = "";
                  switch (app.currentStage) {
                    case "Info":
                      nextPage = "kyc";
                      break;
                    case "KYC":
                      nextPage = "underwriting";
                      break;
                    case "Underwriting":
                      nextPage = "decision";
                      break;
                    default:
                      nextPage = "info";
                  }
                  window.location.href = `/applications/${nextPage}?id=${app._id}`;
                }}
              >
                Continue
              </Button>
            )}
          </div>

          {/* Decision Dialog */}
          <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
            <DialogTitle>Confirm {actionType}</DialogTitle>
            <DialogContent>
              <Typography>
                Are you sure you want to <strong>{actionType}</strong> this
                application?
              </Typography>
              <Typography style={{ marginTop: 8 }}>
                Reason: <em>{decisionReason}</em>
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpenDialog(false)} color="default">
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDecision}
                variant="contained"
                color={actionType === "Approve" ? "primary" : "secondary"}
                disabled={loadingDecision}
              >
                Confirm
              </Button>
            </DialogActions>
          </Dialog>
        </div>
      </div>
    </DashboardLayout>
  );
}
