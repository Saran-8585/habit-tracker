const Habit = require('../models/Habit');
const Streak = require('../models/Streak');

exports.getHabitStreaks = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.habitId, user_id: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const streaks = await Streak.find({ habit_id: req.params.habitId }, { length: -1 });
    res.json(streaks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLongestStreak = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id, is_archived: false });
    const habitIds = habits.map(h => h._id);

    const longest = await Streak.findOne({ habit_id: { $in: habitIds }, is_current: true }, { length: -1 });

    let habitInfo = null;
    if (longest) {
      const h = await Habit.findById(longest.habit_id);
      habitInfo = h ? { id: h._id, name: h.name, icon: h.icon } : null;
    }

    if (!longest) {
      return res.json({ length: 0, habit: null });
    }

    res.json({
      length: longest.length,
      habit: habitInfo,
      start_date: longest.start_date,
      end_date: longest.end_date,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
