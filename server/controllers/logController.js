const HabitLog = require('../models/HabitLog');
const Habit = require('../models/Habit');
const { recalculateStreak } = require('../utils/streakLogic');

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const MILESTONES = [3, 7, 14, 30, 60, 100];

exports.upsertLog = async (req, res) => {
  try {
    const { habit_id, log_date, is_completed, progress_value, note } = req.body;

    const habit = await Habit.findOne({ _id: habit_id, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const date = log_date || formatDate(new Date());

    const existing = await HabitLog.findOne({ habit_id, log_date: date });

    let log;
    if (existing) {
      log = await HabitLog.update(existing._id, {
        is_completed: is_completed !== undefined ? is_completed : !existing.is_completed,
        progress_value: progress_value !== undefined ? progress_value : existing.progress_value,
        note: note !== undefined ? note : existing.note,
      });
    } else {
      log = await HabitLog.create({
        habit_id,
        log_date: date,
        is_completed: is_completed !== undefined ? is_completed : true,
        progress_value: progress_value || null,
        note: note || '',
      });
    }

    const streak = await recalculateStreak(habit_id);

    let milestone = null;
    if (streak && streak.is_current) {
      if (MILESTONES.includes(streak.length)) {
        milestone = streak.length;
      }
    }

    res.json({ log, streak, milestone });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getHabitLogs = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.habitId, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const logs = await HabitLog.find({ habit_id: req.params.habitId }, { log_date: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLogRange = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.habitId, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const { from, to } = req.query;
    const filter = { habit_id: req.params.habitId };

    if (from || to) {
      filter.log_date = {};
      if (from) filter.log_date.$gte = from;
      if (to) filter.log_date.$lte = to;
    }

    const logs = await HabitLog.find(filter, { log_date: 1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateNote = async (req, res) => {
  try {
    const log = await HabitLog.findById(req.params.id);
    if (!log) return res.status(404).json({ error: 'Log not found' });

    const habit = await Habit.findOne({ _id: log.habit_id, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Not authorized' });

    const updated = await HabitLog.update(log._id, { note: req.body.note || '' });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
