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
import Router from "next/router";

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
  const handleContinue = async () => {
    const id = app._id;
    let nextPage = "";

    try {
      switch (app.currentStage) {
        case "Info":
          // Info stage always goes to KYC
          nextPage = "kyc";
          break;

        case "KYC":
          // KYC must be approved to continue
          if (app.kycResult === "Rejected") {
            alert("KYC is rejected. Cannot proceed.");
            return;
          } else if (app.kycResult !== "Approved") {
            alert("KYC is not approved by admin yet.");
            return;
          }

          // Optional: call backend to mark KYC as approved (if needed)
          // await fetch(`/applications/${id}/approve`, { method: "PATCH" });

          nextPage = "underwriting";
          break;

        case "Underwriting":
          // If status is Approved, go to underwriting page
          if (app.currentStatus === "KYC Approved") {
            nextPage = "underwriting"; // redirect to underwriting page
          } else if (
            app.currentStatus !== "In Progress" ||
            !app.underwritingCompleted
          ) {
            alert("Please complete the underwriting first.");
            return;
          } else {
            // Optional: start underwriting if not started yet
            if (!app.underwritingStarted) {
              await fetch(`/applications/${id}/underwriting/start`, {
                method: "PUT",
              });
            }
            nextPage = "decision"; // normal flow
          }
          break;

        case "Decision":
          // Admin must approve/reject in Decision stage
          if (
            !app.decision ||
            (app.decision.status !== "Approved" &&
              app.decision.status !== "Rejected")
          ) {
            alert(
              "Admin must approve or reject the application in Decision stage.",
            );
            return;
          }

          // After Decision, you can go to summary or home
          nextPage = "info";
          break;

        default:
          nextPage = "info";
      }

      // Redirect to the next page
      window.location.href = `/applications/${nextPage}?id=${id}`;
    } catch (err) {
      console.error("Error in handleContinue:", err);
      alert("Something went wrong. Please try again.");
    }
  };

  const handleOpenDialog = (type) => {
    if (!decisionReason.trim()) {
      alert("Please enter a reason before proceeding.");
      return;
    }
    setActionType(type);
    setOpenDialog(true);
  };
  const [kycReason, setKycReason] = useState("");
  const handleKycAction = async (status) => {
    try {
      const payload =
        status === "Approved"
          ? { result: "Approved" }
          : { result: "Rejected", rejectionReason: kycReason };

      const response = await fetch(
        `/api/applications/kyc/complete?id=${app._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Failed to update KYC status");
      }

      const data = await response.json();
      alert(data.message || `KYC ${status} successfully`);
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to update KYC status");
    }
  };

  const handleConfirmDecision = async () => {
    if (!actionType) return;
    setLoadingDecision(true);

    try {
      // Update backend for decision
      const res = await fetch(
        `/api/applications/${app._id}/decision/${actionType.toLowerCase()}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: decisionReason }),
        },
      );
      const data = await res.json();

      // Update frontend state
      setApp({
        ...app,
        decision: {
          status: actionType,
          reason: decisionReason,
        },
        currentStatus: actionType === "Approve" ? "Approved" : "Rejected",
      });

      setOpenDialog(false);
      setLoadingDecision(false);
      alert(data.message || `${actionType} successful`);
    } catch (err) {
      console.error(err);
      setLoadingDecision(false);
    }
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
            <Typography variant="headline">{app.name}</Typography>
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography variant="title">Application Information</Typography>
              <Typography
                variant="subtitle2"
                style={{ fontStyle: "italic", color: "#555" }}
              >
                Created by: {app.createdBy}
              </Typography>
            </div>
            <Divider style={{ marginBottom: 20, marginTop: 10 }} />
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
          <Card style={{ marginBottom: 30, paddingBottom: 10 }}>
            <CardContent>
              <Typography variant="title">KYC Details</Typography>
              <Divider style={{ marginBottom: 20 }} />

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography style={{ marginBottom: 10 }}>
                    <strong>Stage:</strong> KYC
                  </Typography>
                </Grid>

                <Grid item xs={6}>
                  <Typography style={{ marginBottom: 10 }}>
                    <strong>Status:</strong>{" "}
                    <Chip
                      label={app.kycResult || "In Progress"}
                      color={
                        app.kycResult === "Approved"
                          ? "primary"
                          : app.kycResult === "Rejected"
                            ? "secondary"
                            : "default"
                      }
                    />
                  </Typography>
                </Grid>

                {app.kycDetails.idType && (
                  <Grid item xs={6}>
                    <Typography style={{ marginBottom: 10 }}>
                      <strong>ID Type:</strong> {app.kycDetails.idType}
                    </Typography>
                  </Grid>
                )}

                {app.kycDetails.idNumber && (
                  <Grid item xs={6}>
                    <Typography style={{ marginBottom: 10 }}>
                      <strong>ID Number:</strong> {app.kycDetails.idNumber}
                    </Typography>
                  </Grid>
                )}

                {app.kycDetails.address && (
                  <Grid item xs={12}>
                    <Typography style={{ marginBottom: 10 }}>
                      <strong>Address:</strong> {app.kycDetails.address}
                    </Typography>
                  </Grid>
                )}

                {app.kycDetails.document && (
                  <Grid item xs={12}>
                    <Typography style={{ marginBottom: 10 }}>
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

                <Grid item xs={6}>
                  <Typography>
                    <strong>Verification Result:</strong>{" "}
                    <Chip
                      label={app.verificationStatus || "In Progress"}
                      color={
                        app.verificationStatus === "Verified"
                          ? "primary"
                          : app.verificationStatus === "Failed"
                            ? "secondary"
                            : "default"
                      }
                    />
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}

        {/* Underwriting Details */}
        {app.underwriting && (
          <Card style={{ marginBottom: 30 }}>
            <CardContent>
              <Typography variant="title">Underwriting Details</Typography>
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
                    <strong>Decision:</strong>{" "}
                    {app.underwriting.decision || "-"}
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

        {/* Decision Card (once decision is made) */}
        {app.decision && (
          <Card style={{ marginTop: 30 }}>
            <CardContent>
              <Typography variant="title">Decision Summary</Typography>
              <Divider style={{ marginBottom: 16 }} />
              <Typography>
                <strong>Status:</strong>{" "}
                <Chip
                  label={app.decision.status}
                  color={
                    app.decision.status === "Approved" ? "primary" : "secondary"
                  }
                />
              </Typography>
              <Typography style={{ marginTop: 8 }}>
                <strong>Reason:</strong> {app.decision.reason}
              </Typography>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        {/* =========================================
    KYC ADMIN APPROVAL CARD (Admin Only)
   ========================================= */}
        {isAdmin &&
          app.currentStage === "KYC" &&
          app.currentStatus === "Pending Admin Approval" && (
            <Card
              style={{
                marginTop: 30,
                padding: 25,
                width: "420px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            >
              <Typography variant="h6" style={{ marginBottom: 15 }}>
                KYC Verification
              </Typography>

              <TextField
                label="Reason"
                multiline
                rows={3}
                variant="outlined"
                fullWidth
                value={kycReason}
                onChange={(e) => setKycReason(e.target.value)}
                placeholder="Enter reason for approval / rejection"
                style={{ marginBottom: 20 }}
              />

              <div style={{ display: "flex", gap: 12 }}>
                <Button
                  variant="contained"
                  color="primary"
                  disabled={!kycReason.trim()}
                  onClick={() => handleKycAction("Approved")}
                  style={{ minWidth: 120 }}
                >
                  Approve
                </Button>

                <Button
                  variant="contained"
                  color="secondary"
                  disabled={!kycReason.trim()}
                  onClick={() => handleKycAction("Rejected")}
                  style={{ minWidth: 120 }}
                >
                  Reject
                </Button>
              </div>
            </Card>
          )}

        {/* =========================================
    DECISION APPROVAL SECTION (Admin)
   ========================================= */}
        {isAdmin &&
          app.currentStage === "Decision" &&
          !app.decision &&
          app.currentStatus === "In Progress" && (
            <Card
              style={{
                marginTop: 30,
                padding: 25,
                width: "420px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            >
              <Typography variant="h6" style={{ marginBottom: 15 }}>
                Final Decision
              </Typography>

              <TextField
                label="Reason"
                multiline
                rows={3}
                variant="outlined"
                fullWidth
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                placeholder="Enter approval / rejection reason"
                style={{ marginBottom: 20 }}
              />

              <div style={{ display: "flex", gap: 12 }}>
                <Button
                  variant="contained"
                  color="primary"
                  disabled={!decisionReason.trim() || loadingDecision}
                  onClick={() => handleOpenDialog("Approve")}
                  style={{ minWidth: 120 }}
                >
                  Approve
                </Button>

                <Button
                  variant="contained"
                  color="secondary"
                  disabled={!decisionReason.trim() || loadingDecision}
                  onClick={() => handleOpenDialog("Reject")}
                  style={{ minWidth: 120 }}
                >
                  Reject
                </Button>
              </div>
            </Card>
          )}

        {/* =========================================
    BACK + CONTINUE BUTTONS (SEPARATE)
   ========================================= */}
        <div
          style={{
            marginTop: 40,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          {/* BACK BUTTON */}
          <Button variant="outlined" onClick={() => window.history.back()}>
            Back
          </Button>

          {/* ============================
     CONTINUE BUTTON
============================ */}
          {/* Show Continue button if:
    1. App created by admin
    2. App created by user AND NOT waiting for KYC/Decision approval */}
          {(isAdmin && app.createdBy === "admin") || // admin can continue only for admin-created apps
          (!isAdmin &&
            app.createdBy === "user" &&
            app.currentStatus !== "Pending Admin Approval" && app.currentStage !== "Decision") ? (
            <Button
              variant="contained"
              color="primary"
              onClick={handleContinue}
            >
              Continue
            </Button>
          ) : null}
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
    </DashboardLayout>
  );
}
