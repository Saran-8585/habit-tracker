const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  habit_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
  reminder_time: { type: String, required: true },
  is_active: { type: Boolean, default: true },
  days_active: { type: [String], default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
}, { timestamps: { createdAt: 'created_at' } });

module.exports = mongoose.model('Reminder', reminderSchema);
