const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '' },
  requester: { type: String, default: 'Anonymous' },
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['Open','In Progress','Closed'], default: 'Open' },
  priority: { type: String, enum: ['Low','Medium','High','Critical'], default: 'Medium' },
  category: { type: String, default: 'General' },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  attachments: [{ filename: String, url: String }],
  comments: [{
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    text: String,
    createdAt: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ticketSchema.pre('save', function(next){
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Ticket', ticketSchema);
