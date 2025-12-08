const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');
const { auth, permit } = require('../middleware/auth');

// Build filter based on query + role
function buildFilter(query, user) {
  const { status, priority, assignee, q } = query;
  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignee) filter.assignee = assignee;

  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { requester: { $regex: q, $options: 'i' } }
    ];
  }

  // non-admin users only see their own tickets (requested or assigned)
  if (user.role !== 'Admin') {
    filter.$or = filter.$or || [];
    filter.$or.push({ requesterId: user._id }, { assignee: user._id });
  }

  return filter;
}

// GET /api/tickets  - list with query filters + pagination
router.get('/', auth, async (req, res) => {
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const skip = (page - 1) * limit;

  const filter = buildFilter(req.query, req.user);

  const [items, total] = await Promise.all([
    Ticket.find(filter)
      .populate('assignee', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Ticket.countDocuments(filter)
  ]);

  res.json({
    items,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1
  });
});

// GET /api/tickets/:id  - single ticket
router.get('/:id', auth, async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)
    .populate('assignee', 'name email role')
    .populate('comments.author', 'name email');

  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  if (req.user.role !== 'Admin') {
    const isOwner = ticket.requesterId && ticket.requesterId.toString() === req.user._id.toString();
    const isAssignee = ticket.assignee && ticket.assignee.toString() === req.user._id.toString();
    if (!isOwner && !isAssignee) {
      return res.status(403).json({ message: 'Forbidden' });
    }
  }

  res.json(ticket);
});

// POST /api/tickets  - create ticket
router.post('/', auth, async (req, res) => {
  const data = req.body;

  const ticket = await Ticket.create({
    title: data.title,
    description: data.description || '',
    requester: req.user.name || 'Anonymous',
    requesterId: req.user._id,
    status: data.status || 'Open',
    priority: data.priority || 'Medium',
    category: data.category || 'General',
    assignee: data.assignee || null,
    attachments: data.attachments || []
  });

  res.status(201).json(ticket);
});

// PUT /api/tickets/:id  - update ticket
router.put('/:id', auth, async (req, res) => {
  const data = req.body;
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  // non-admin perms: owner or assignee can edit; otherwise forbidden
  if (req.user.role !== 'Admin') {
    const isOwner = ticket.requesterId && ticket.requesterId.toString() === req.user._id.toString();
    const isAssignee = ticket.assignee && ticket.assignee.toString() === req.user._id.toString();
    if (!isOwner && !isAssignee) {
      return res.status(403).json({ message: 'Forbidden' });
    }
  }

  if (data.title !== undefined) ticket.title = data.title;
  if (data.description !== undefined) ticket.description = data.description;
  if (data.status !== undefined) ticket.status = data.status;
  if (data.priority !== undefined) ticket.priority = data.priority;
  if (data.category !== undefined) ticket.category = data.category;
  if (data.assignee !== undefined) ticket.assignee = data.assignee;
  if (data.attachments !== undefined) ticket.attachments = data.attachments;

  // add comment if present
  if (data.comment) {
    ticket.comments.push({ author: req.user._id, text: data.comment });
  }

  ticket.updatedAt = new Date();
  await ticket.save();

  res.json(ticket);
});

// PATCH /api/tickets/:id/comment  - add comment only
router.patch('/:id/comment', auth, async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ message: 'Missing comment text' });

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  ticket.comments.push({ author: req.user._id, text });
  ticket.updatedAt = new Date();
  await ticket.save();

  res.json(ticket);
});

// DELETE /api/tickets/:id  - admin only
router.delete('/:id', auth, permit('Admin'), async (req, res) => {
  await Ticket.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
