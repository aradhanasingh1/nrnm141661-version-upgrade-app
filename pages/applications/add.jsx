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

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    setSuccess(true); // show success message
    setOpen(false);   // close the dialog
    setTimeout(() => {
      window.location.href = "/applications"; // redirect back to list
    }, 1500);
  };

  const handleClose = () => {
    setOpen(false);
    window.location.href = "/applications"; // go back to list immediately
  };

  return (
    <DashboardLayout>
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle style={{ display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
          <IconButton onClick={handleClose}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          <TextField name="name" label="Name" fullWidth margin="normal" onChange={handleChange} />
          <TextField name="email" label="Email" fullWidth margin="normal" onChange={handleChange} />
          <TextField name="phone" label="Phone" fullWidth margin="normal" onChange={handleChange} />
          <TextField name="education" label="Education" fullWidth margin="normal" onChange={handleChange} />
          <TextField name="address" label="Address" fullWidth margin="normal" onChange={handleChange} />

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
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
        message="Application saved successfully!"
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </DashboardLayout>
  );
}
