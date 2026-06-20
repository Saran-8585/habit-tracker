const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  has_onboarded: { type: Boolean, default: false },
  week_starts_on: { type: String, default: 'Monday', enum: ['Sunday', 'Monday'] },
  theme_preference: { type: String, default: 'light', enum: ['light', 'dark'] },
  default_reminder_time: { type: String, default: '09:00' },
}, { timestamps: { createdAt: 'created_at' } });

module.exports = mongoose.model('User', userSchema);
