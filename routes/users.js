const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { auth, permit } = require('../middleware/auth');

// GET /api/users  (admin+)
router.get('/', auth, permit('Admin'), async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
});

// GET /api/users/me
router.get('/me', auth, async (req, res) => {
  res.json(req.user);
});

// PUT /api/users/:id  (admin only)
router.put('/:id', auth, permit('Admin'), async (req, res) => {
  const data = req.body;
  const user = await User.findByIdAndUpdate(req.params.id, data, { new: true }).select('-password');
  res.json(user);
});

module.exports = router;
