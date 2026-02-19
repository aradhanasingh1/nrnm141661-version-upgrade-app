// @ts-nocheck
import React, { useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Button,
  Snackbar,
  IconButton,
} from "@material-ui/core";
import CloseIcon from "@material-ui/icons/Close";

export default function AddApplication() {
  const [open, setOpen] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    education: "",
    address: "",
  });
  const [success, setSuccess] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");

      const payload = {
        ...formData,
        createdBy: user.role,
        createdUsername: user.username,
        createdUserRole: user.role,
      };

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      console.log("PAYLOAD:", payload); // <-- TEMP DEBUG

      if (!res.ok) throw new Error("Failed to save application");

      setSuccess(true);
      setOpen(false);

      setTimeout(() => {
        window.location.href = "/applications";
      }, 1500);
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  // Close dialog
  const handleClose = () => {
    setOpen(false);
    window.location.href = "/applications";
  };

  return (
    <DashboardLayout>
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle style={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton onClick={handleClose}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          <TextField
            name="name"
            label="Name"
            fullWidth
            margin="normal"
            onChange={handleChange}
          />
          <TextField
            name="email"
            label="Email"
            fullWidth
            margin="normal"
            onChange={handleChange}
          />
          <TextField
            name="phone"
            label="Phone"
            fullWidth
            margin="normal"
            onChange={handleChange}
          />
          <TextField
            name="education"
            label="Education"
            fullWidth
            margin="normal"
            onChange={handleChange}
          />
          <TextField
            name="address"
            label="Address"
            fullWidth
            margin="normal"
            onChange={handleChange}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 16,
            }}
          >
            <Button variant="contained" color="primary" onClick={handleSubmit}>
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Success Snackbar */}
      <Snackbar
        open={success}
        autoHideDuration={2000}
        onClose={() => setSuccess(false)}
        message={<span>Application saved successfully!</span>}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </DashboardLayout>
  );
}
