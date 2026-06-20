const mongoose = require('mongoose');

const habitLogSchema = new mongoose.Schema({
  habit_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
  log_date: { type: String, required: true },
  is_completed: { type: Boolean, default: true },
  progress_value: { type: Number, default: null },
  note: { type: String, default: '' },
}, { timestamps: { createdAt: 'logged_at' } });

habitLogSchema.index({ habit_id: 1, log_date: 1 }, { unique: true });

module.exports = mongoose.model('HabitLog', habitLogSchema);
