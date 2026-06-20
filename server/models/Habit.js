const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  icon: { type: String, default: 'Dumbbell' },
  category: { type: String, default: 'Health', enum: ['Health', 'Fitness', 'Mindfulness', 'Productivity', 'Learning', 'Social', 'Other'] },
  description: { type: String, default: '' },
  frequency_type: { type: String, default: 'daily', enum: ['daily', 'specific_days', 'times_per_week', 'custom_interval'] },
  frequency_days: { type: [String], default: [] },
  frequency_count: { type: Number, default: null },
  custom_interval: { type: Number, default: null },
  time_of_day: { type: String, default: 'Anytime', enum: ['Morning', 'Afternoon', 'Evening', 'Anytime'] },
  target_value: { type: Number, default: null },
  target_unit: { type: String, default: '' },
  color_theme: { type: String, default: '#0d9488' },
  start_date: { type: String, required: true },
  reminder_enabled: { type: Boolean, default: false },
  reminder_time: { type: String, default: '09:00' },
  is_archived: { type: Boolean, default: false },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

module.exports = mongoose.model('Habit', habitSchema);
