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
  Paper,
  FormControlLabel,
  Switch,
  Chip,
  CircularProgress,
} from "@material-ui/core";

import * as z from "zod";

class KYCPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      id: "",
      idType: "",
      idNumber: "",
      addressLine1: "",
      city: "",
      state: "",
      pincode: "",
      verificationResult: "Verified",
      kycResult: "",
      selectedFile: null,
      submitting: false,
      loading: false,
      appStage: "",
    };
    this.fileInput = null;
  }

  async componentDidMount() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "";

    if (!id || id.length !== 24) {
      alert("Invalid application ID");
      Router.push("/applications");
      return;
    }

    this.setState({ id, loading: true });

    try {
      const res = await fetch(`/api/applications?id=${id}`);
      const data = await res.json();

      if (!res.ok || !data.data) {
        alert("Application not found");
        Router.push("/applications");
        return;
      }

      const app = data.data;

      // 🚨 STAGE GUARD
      if (app.currentStage !== "KYC") {
        alert("You must complete Info stage first.");
        Router.push(`/applications/detail?id=${id}`);
        return;
      }

      this.setState({
        appStage: app.currentStage,
        loading: false,
      });
    } catch (err) {
      alert("Failed to load application");
      Router.push("/applications");
    }
  }

  handleFileChange = (event) => {
    const files = event.target.files;
    const file = files && files[0] ? files[0] : null;
    if (!file) return;
    this.setState({ selectedFile: file });
  };

  getValidationSchema = (idType) => {
    switch (idType) {
      case "Aadhar":
        return z.object({
          idNumber: z.string().regex(/^\d{12}$/, "Aadhar must be 12 digits"),
        });
      case "PAN":
        return z.object({
          idNumber: z
            .string()
            .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN"),
        });
      case "Passport":
        return z.object({
          idNumber: z
            .string()
            .regex(
              /^[A-PR-WYa-pr-wy][1-9]\d\s?\d{4}[1-9]$/,
              "Invalid Passport",
            ),
        });
      case "Driving License":
        return z.object({
          idNumber: z.string().min(5, "Invalid Driving License number"),
        });
      default:
        return z.object({
          idNumber: z.string().min(1, "ID Number is required"),
        });
    }
  };

  handleSubmit = async () => {
    const {
      id,
      idType,
      idNumber,
      addressLine1,
      city,
      state,
      pincode,
      selectedFile,
      verificationResult,
    } = this.state;

    if (!id || id.length !== 24) {
      alert("Invalid application ID");
      return;
    }

    if (!selectedFile) {
      alert("Please upload document");
      return;
    }

    const formData = new FormData();

    formData.append("idType", idType);
    formData.append("idNumber", idNumber);
    formData.append(
      "address",
      `${addressLine1}, ${city}, ${state}, ${pincode}`,
    );
    formData.append("verificationResult", verificationResult);
    formData.append("document", selectedFile);

    try {
      const res = await fetch(`/api/applications/kyc/submit?id=${id}`, {
        method: "PUT",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        if (data && data.error && data.error.message) {
          alert(data.error.message);
        } else {
          alert("KYC submission failed");
        }
        return;
      }

      alert("KYC submitted successfully");

      // Navigate without router
      window.location.href = `/applications/detail?id=${id}`;
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  // handleComplete = async () => {
  //   const { id, verificationResult } = this.state;
  //   this.setState({ loading: true });
  //   try {
  //     const res = await fetch(`/api/applications/kyc/complete?id=${id}`, {
  //       method: "PUT",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({ result: verificationResult }),
  //     });

  //     const data = await res.json();
  //     if (!res.ok) throw new Error(data.error);

  //     this.setState({ kycStatus: verificationResult });

  //     if (verificationResult === "Verified") {
  //       Router.push(`/applications/underwriter?id=${id}`);
  //     } else {
  //       Router.back();
  //     }
  //   } catch (err) {
  //     alert(err.message || "Something went wrong");
  //   } finally {
  //     this.setState({ loading: false });
  //   }
  // };

  render() {
    const {
      idType,
      idNumber,
      addressLine1,
      city,
      state,
      pincode,
      verificationResult,
      kycStatus,
      selectedFile,
      submitting,
      loading,
    } = this.state;

    return (
      <DashboardLayout>
        <div style={{ padding: 32 }}>
          <Typography variant="headline" gutterBottom>
            KYC Verification
          </Typography>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Complete identity verification before proceeding.
          </Typography>

          <Grid container spacing={24}>
            <Grid item xs={12}>
              <Card elevation={6} style={{ borderRadius: 12 }}>
                <CardContent>
                  <Typography variant="headline">Identity Details</Typography>
                  <Divider style={{ margin: "10px 0 20px 0" }} />
                  <Grid container spacing={24}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        select
                        fullWidth
                        label="Government ID Type"
                        value={idType}
                        onChange={(e) =>
                          this.setState({ idType: e.target.value })
                        }
                      >
                        <MenuItem value="Aadhar">Aadhar</MenuItem>
                        <MenuItem value="PAN">PAN</MenuItem>
                        <MenuItem value="Passport">Passport</MenuItem>
                        <MenuItem value="Driving License">
                          Driving License
                        </MenuItem>
                      </TextField>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="ID Number"
                        value={idNumber}
                        onChange={(e) =>
                          this.setState({ idNumber: e.target.value })
                        }
                      />
                    </Grid>

                    <Grid item xs={12}>
                      <Paper
                        style={{
                          padding: 15,
                          textAlign: "center",
                          background: "#f0f3f5",
                          borderRadius: 8,
                          border: "1px solid #ccc",
                        }}
                      >
                        <Typography variant="body2" gutterBottom>
                          Upload ID Proof
                        </Typography>
                        <input
                          type="file"
                          style={{ display: "none" }}
                          ref={(ref) => (this.fileInput = ref)}
                          onChange={this.handleFileChange}
                        />
                        <Button
                          variant="contained"
                          color={selectedFile ? "default" : "primary"}
                          onClick={() =>
                            this.fileInput && this.fileInput.click()
                          }
                          style={{ marginTop: 10 }}
                        >
                          {selectedFile ? "Change Document" : "Upload Document"}
                        </Button>

                        {selectedFile && (
                          <Typography variant="body2" style={{ marginTop: 8 }}>
                            Selected: {selectedFile.name}
                          </Typography>
                        )}
                      </Paper>
                    </Grid>
                  </Grid>

                  {/* Address */}
                  <div style={{ marginTop: 32 }}>
                    <Typography variant="headline">
                      Residential Address
                    </Typography>
                    <Divider style={{ margin: "10px 0 20px 0" }} />
                    <Grid container spacing={24}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Address Line"
                          value={addressLine1}
                          onChange={(e) =>
                            this.setState({ addressLine1: e.target.value })
                          }
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <TextField
                          fullWidth
                          label="City"
                          value={city}
                          onChange={(e) =>
                            this.setState({ city: e.target.value })
                          }
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <TextField
                          fullWidth
                          label="State"
                          value={state}
                          onChange={(e) =>
                            this.setState({ state: e.target.value })
                          }
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <TextField
                          fullWidth
                          label="Pincode"
                          value={pincode}
                          onChange={(e) =>
                            this.setState({ pincode: e.target.value })
                          }
                        />
                      </Grid>
                    </Grid>
                  </div>

                  {/* Verification */}
                  <div style={{ marginTop: 32 }}>
                    <Typography variant="headline">
                      Verification Result
                    </Typography>
                    <Divider style={{ margin: "10px 0 20px 0" }} />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={verificationResult === "Verified"}
                          onChange={(e) =>
                            this.setState({
                              verificationResult: e.target.checked
                                ? "Verified"
                                : "Failed",
                            })
                          }
                          color="primary"
                        />
                      }
                      label={verificationResult}
                    />

                    {/* {kycStatus && (
                      <div style={{ marginTop: 16 }}>
                        <Chip
                          label={`KYC Status: ${kycStatus}`}
                          color={
                            kycStatus === "Verified" ? "primary" : "secondary"
                          }
                        />
                      </div>
                    )} */}
                  </div>

                  {/* Buttons */}
                  <div
                    style={{
                      marginTop: 32,
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <Button
                      variant="outlined"
                      onClick={() =>
                        Router.push(`/applications/detail?id=${this.state.id}`)
                      }
                    >
                      Cancel
                    </Button>
                    <div>
                      <Button
                        variant="contained"
                        style={{ marginRight: 10 }}
                        onClick={this.handleSubmit}
                        disabled={submitting}
                      >
                        {submitting ? (
                          <CircularProgress size={20} />
                        ) : (
                          "Submit KYC"
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </div>
      </DashboardLayout>
    );
  }
}

export default KYCPage;
