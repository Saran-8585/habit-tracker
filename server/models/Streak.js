const mongoose = require('mongoose');

const streakSchema = new mongoose.Schema({
  habit_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
  start_date: { type: String, required: true },
  end_date: { type: String, required: true },
  length: { type: Number, required: true },
  is_current: { type: Boolean, default: false },
});

module.exports = mongoose.model('Streak', streakSchema);
