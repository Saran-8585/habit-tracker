const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Streak = require('../models/Streak');
const Reminder = require('../models/Reminder');
const { recalculateStreak } = require('../utils/streakLogic');

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isScheduledToday(habit) {
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const dayName = dayNames[today.getDay()];

  if (habit.start_date && dateStr < habit.start_date) return false;

  switch (habit.frequency_type) {
    case 'daily':
      return true;
    case 'specific_days':
      return (habit.frequency_days || []).includes(dayName);
    case 'times_per_week':
      return true;
    case 'custom_interval': {
      if (!habit.start_date || !habit.custom_interval) return false;
      const start = new Date(habit.start_date + 'T00:00:00');
      const diff = Math.round((today - start) / (1000 * 60 * 60 * 24));
      return diff % habit.custom_interval === 0;
    }
    default:
      return true;
  }
}

exports.getHabits = async (req, res) => {
  try {
    const { archived, category, frequency } = req.query;
    const filter = { user_id: req.user._id };

    if (archived === 'true') filter.is_archived = true;
    else if (archived === 'false' || !archived) filter.is_archived = false;

    if (category) filter.category = category;
    if (frequency) filter.frequency_type = frequency;

    const habits = await Habit.find(filter);

    const result = await Promise.all(habits.map(async (habit) => {
      const currentStreak = await Streak.findOne({ habit_id: habit._id, is_current: true });
      const todayStr = formatDate(new Date());
      const todayLog = await HabitLog.findOne({ habit_id: habit._id, log_date: todayStr });
      const totalLogs = await HabitLog.countDocuments({ habit_id: habit._id, is_completed: true });

      return {
        ...habit,
        current_streak: currentStreak ? currentStreak.length : 0,
        completed_today: !!todayLog,
        total_completions: totalLogs,
      };
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTodayHabits = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id, is_archived: false });
    const todayStr = formatDate(new Date());

    const todayHabits = await Promise.all(
      habits
        .filter(isScheduledToday)
        .map(async (habit) => {
          const currentStreak = await Streak.findOne({ habit_id: habit._id, is_current: true });
          const todayLog = await HabitLog.findOne({ habit_id: habit._id, log_date: todayStr });

          return {
            ...habit,
            current_streak: currentStreak ? currentStreak.length : 0,
            completed_today: todayLog ? !!todayLog.is_completed : false,
            today_log_id: todayLog ? todayLog._id : null,
            progress_value: todayLog ? todayLog.progress_value : null,
            note: todayLog ? todayLog.note : '',
          };
        })
    );

    res.json(todayHabits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const currentStreak = await Streak.findOne({ habit_id: habit._id, is_current: true });
    const longestStreak = await Streak.findOne({ habit_id: habit._id }, { length: -1 });
    const totalLogs = await HabitLog.countDocuments({ habit_id: habit._id, is_completed: true });

    const thirtyDaysAgo = addDays(formatDate(new Date()), -30);
    const recentLogs = await HabitLog.countDocuments({
      habit_id: habit._id,
      is_completed: true,
      log_date: { $gte: thirtyDaysAgo },
    });

    const todayStr = formatDate(new Date());
    const todayLog = await HabitLog.findOne({ habit_id: habit._id, log_date: todayStr });

    res.json({
      ...habit,
      current_streak: currentStreak ? currentStreak.length : 0,
      longest_streak: longestStreak ? longestStreak.length : 0,
      total_completions: totalLogs,
      completion_rate_30: recentLogs,
      completed_today: todayLog ? !!todayLog.is_completed : false,
      today_log_id: todayLog ? todayLog._id : null,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createHabit = async (req, res) => {
  try {
    const habitData = {
      ...req.body,
      user_id: req.user._id,
      start_date: req.body.start_date || formatDate(new Date()),
    };

    const habit = await Habit.create(habitData);

    if (habit.reminder_enabled) {
      await Reminder.create({
        habit_id: habit._id,
        reminder_time: habit.reminder_time,
        is_active: true,
        days_active: habit.frequency_type === 'specific_days' ? habit.frequency_days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      });
    }

    res.status(201).json(habit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const updated = await Habit.update(habit._id, req.body);

    if (req.body.reminder_enabled) {
      await Reminder.findOneAndUpdate(
        { habit_id: habit._id },
        {
          reminder_time: updated.reminder_time,
          days_active: updated.frequency_type === 'specific_days' ? updated.frequency_days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        },
        { upsert: true }
      );
    } else if (req.body.reminder_enabled === false) {
      await Reminder.deleteMany({ habit_id: habit._id });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.archiveHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      { is_archived: true },
      { new: true }
    );
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    res.json(habit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.restoreHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      { is_archived: false },
      { new: true }
    );
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    res.json(habit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    await Promise.all([
      HabitLog.deleteMany({ habit_id: habit._id }),
      Streak.deleteMany({ habit_id: habit._id }),
      Reminder.deleteMany({ habit_id: habit._id }),
    ]);

    await Habit.deleteOne({ _id: habit._id });

    res.json({ message: 'Habit deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}
