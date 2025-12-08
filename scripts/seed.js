require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Ticket = require('../models/Ticket');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/violetdesk');
  await User.deleteMany({});
  await Ticket.deleteMany({});

  const pwd = await bcrypt.hash('password123', 10);
  const admin = await User.create({ name: 'Admin', email: 'admin@violet.local', password: pwd, role: 'Admin' });
  const agent = await User.create({ name: 'Asha', email: 'asha@violet.local', password: pwd, role: 'Agent' });

  await Ticket.create([
    { title: 'Seed: Login not working', description: 'User cannot log in', requester: 'Ravi', status: 'Open', priority: 'High', assignee: agent._id },
    { title: 'Seed: Billing issue', description: 'Invoice mismatch', requester: 'Sita', status: 'In Progress', priority: 'Medium', assignee: admin._id }
  ]);

  console.log('Seed done');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
