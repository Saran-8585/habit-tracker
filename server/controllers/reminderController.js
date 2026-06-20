const Habit = require('../models/Habit');
const Reminder = require('../models/Reminder');

exports.getReminders = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id }).select('_id name icon');
    const habitIds = habits.map(h => h._id);

    const reminders = await Reminder.find({ habit_id: { $in: habitIds } }).populate('habit_id', 'name icon');

    const result = reminders.map(r => ({
      _id: r._id,
      habit_id: r.habit_id?._id,
      habit_name: r.habit_id?.name || 'Unknown',
      habit_icon: r.habit_id?.icon || 'Bell',
      reminder_time: r.reminder_time,
      is_active: r.is_active,
      days_active: r.days_active,
      created_at: r.created_at,
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateReminder = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.habitId, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const reminder = await Reminder.findOneAndUpdate(
      { habit_id: req.params.habitId },
      {
        reminder_time: req.body.reminder_time,
        days_active: req.body.days_active || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      { new: true, upsert: true }
    );

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.toggleReminder = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.habitId, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const reminder = await Reminder.findOne({ habit_id: req.params.habitId });
    if (!reminder) return res.status(404).json({ error: 'Reminder not found' });

    reminder.is_active = !reminder.is_active;
    await reminder.save();

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
