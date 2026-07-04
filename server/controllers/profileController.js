const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Streak = require('../models/Streak');
const Reminder = require('../models/Reminder');

exports.updateProfile = async (req, res) => {
  try {
    const { name, email, week_starts_on, theme_preference, default_reminder_time } = req.body;

    const fields = {};
    if (name) fields.name = name;
    if (email) fields.email = email.toLowerCase();
    if (week_starts_on) fields.week_starts_on = week_starts_on;
    if (theme_preference) fields.theme_preference = theme_preference;
    if (default_reminder_time) fields.default_reminder_time = default_reminder_time;

    const user = await User.update(req.user._id, fields);

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      has_onboarded: !!user.has_onboarded,
      week_starts_on: user.week_starts_on,
      theme_preference: user.theme_preference,
      default_reminder_time: user.default_reminder_time,
      created_at: user.created_at,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updatePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current and new password required' });
    }

    const user = await User.findById(req.user._id);
    const isMatch = await bcrypt.compare(current_password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(new_password, salt);
    await User.updatePassword(req.user._id, hashed);

    res.json({ message: 'Password updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.exportData = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id });
    const habitIds = habits.map(h => h._id);

    const logs = await HabitLog.find({ habit_id: { $in: habitIds } });
    const streaks = await Streak.find({ habit_id: { $in: habitIds } });
    const reminders = await Reminder.find({ habit_id: { $in: habitIds } });

    const exportData = {
      exported_at: new Date().toISOString(),
      user: {
        name: req.user.name,
        email: req.user.email,
        created_at: req.user.created_at,
      },
      habits,
      logs,
      streaks,
      reminders,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=habit-tracker-export.json');
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.clearData = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id });
    const habitIds = habits.map(h => h._id);

    await Promise.all([
      Habit.deleteMany({ user_id: req.user._id }),
      HabitLog.deleteMany({ habit_id: { $in: habitIds } }),
      Streak.deleteMany({ habit_id: { $in: habitIds } }),
      Reminder.deleteMany({ habit_id: { $in: habitIds } }),
    ]);

    res.json({ message: 'All data cleared' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
