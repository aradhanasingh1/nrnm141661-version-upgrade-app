const express = require('express');
const auth = require('../middleware/auth'); // Import the updated middleware

const router = express.Router();

// Publicly authenticated route
router.get('/profile', auth(), (req, res) => {
  res.json({ user: req.user });
});

// Admin-only route
router.get('/admin-settings', auth(['admin']), (req, res) => {
  res.json({ message: "Welcome Admin", data: req.user });
});

module.exports = router;