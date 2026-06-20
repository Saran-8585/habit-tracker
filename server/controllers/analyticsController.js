const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Streak = require('../models/Streak');

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

exports.getSummary = async (req, res) => {
  try {
    const activeHabits = await Habit.countDocuments({ user_id: req.user._id, is_archived: false });
    const totalCompletions = await HabitLog.countDocuments({
      habit_id: { $in: (await Habit.find({ user_id: req.user._id }).select('_id')).map(h => h._id) },
      is_completed: true,
    });

    const thirtyDaysAgo = addDays(formatDate(new Date()), -30);
    const today = formatDate(new Date());

    const recentLogs = await HabitLog.find({
      log_date: { $gte: thirtyDaysAgo, $lte: today },
      is_completed: true,
    }).populate('habit_id');

    const scheduledDays = activeHabits * 30;
    const recentCompleted = recentLogs.length;
    const completionRate = scheduledDays > 0 ? Math.round((recentCompleted / scheduledDays) * 100) : 0;

    const activeStreaks = await Streak.countDocuments({
      habit_id: { $in: (await Habit.find({ user_id: req.user._id, is_archived: false }).select('_id')).map(h => h._id) },
      is_current: true,
    });

    res.json({
      active_habits: activeHabits,
      completion_rate_30: completionRate,
      total_completions: totalCompletions,
      active_streaks: activeStreaks,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTrend = async (req, res) => {
  try {
    const period = parseInt(req.query.period) || 30;
    const habitIds = (await Habit.find({ user_id: req.user._id, is_archived: false }).select('_id')).map(h => h._id);

    const fromDate = addDays(formatDate(new Date()), -period);
    const today = formatDate(new Date());

    const logs = await HabitLog.find({
      habit_id: { $in: habitIds },
      log_date: { $gte: fromDate, $lte: today },
      is_completed: true,
    });

    const dailyMap = {};
    for (let i = 0; i <= period; i++) {
      const d = addDays(fromDate, i);
      dailyMap[d] = { date: d, completed: 0, total: 0 };
    }

    logs.forEach(log => {
      if (dailyMap[log.log_date]) {
        dailyMap[log.log_date].completed++;
      }
    });

    Object.keys(dailyMap).forEach(date => {
      dailyMap[date].total = habitIds.length;
      dailyMap[date].rate = habitIds.length > 0 ? Math.round((dailyMap[date].completed / habitIds.length) * 100) : 0;
    });

    res.json(Object.values(dailyMap));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getByCategory = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id, is_archived: false });
    const result = [];

    for (const habit of habits) {
      const count = await HabitLog.countDocuments({ habit_id: habit._id, is_completed: true });
      const existing = result.find(r => r.category === habit.category);
      if (existing) {
        existing.count += count;
      } else {
        result.push({ category: habit.category, count });
      }
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getByDayOfWeek = async (req, res) => {
  try {
    const habitIds = (await Habit.find({ user_id: req.user._id, is_archived: false }).select('_id')).map(h => h._id);

    const logs = await HabitLog.find({
      habit_id: { $in: habitIds },
      is_completed: true,
    });

    const dayCounts = { Sunday: 0, Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0 };
    const dayTotals = { Sunday: 0, Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0 };

    logs.forEach(log => {
      const d = new Date(log.log_date + 'T00:00:00');
      const dayName = dayNames[d.getDay()];
      dayCounts[dayName] = (dayCounts[dayName] || 0) + 1;
    });

    const thirtyDaysAgo = addDays(formatDate(new Date()), -30);
    for (let i = 0; i < 30; i++) {
      const d = addDays(thirtyDaysAgo, i);
      const date = new Date(d + 'T00:00:00');
      const dayName = dayNames[date.getDay()];
      dayTotals[dayName] = (dayTotals[dayName] || 0) + 1;
    }

    const result = dayNames.map(name => ({
      day: name,
      count: dayCounts[name] || 0,
      total: dayTotals[name] || 0,
      rate: dayTotals[name] > 0 ? Math.round(((dayCounts[name] || 0) / dayTotals[name]) * 100) : 0,
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getHeatmap = async (req, res) => {
  try {
    const habitIds = (await Habit.find({ user_id: req.user._id, is_archived: false }).select('_id')).map(h => h._id);

    const today = new Date();
    const oneYearAgo = new Date(today);
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const fromDate = formatDate(oneYearAgo);
    const toDate = formatDate(today);

    const logs = await HabitLog.find({
      habit_id: { $in: habitIds },
      log_date: { $gte: fromDate, $lte: toDate },
      is_completed: true,
    });

    const dailyCounts = {};
    logs.forEach(log => {
      dailyCounts[log.log_date] = (dailyCounts[log.log_date] || 0) + 1;
    });

    const maxHabits = habitIds.length || 1;
    const heatmap = Object.keys(dailyCounts).map(date => ({
      date,
      count: dailyCounts[date],
      intensity: Math.min(dailyCounts[date] / maxHabits, 1),
    }));

    res.json(heatmap);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getBestPerforming = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id, is_archived: false });
    const thirtyDaysAgo = addDays(formatDate(new Date()), -30);

    const results = await Promise.all(
      habits.map(async (habit) => {
        const totalLogs = await HabitLog.countDocuments({
          habit_id: habit._id,
          is_completed: true,
          log_date: { $gte: thirtyDaysAgo },
        });

        const currentStreak = await Streak.findOne({ habit_id: habit._id, is_current: true });

        return {
          id: habit._id,
          name: habit.name,
          icon: habit.icon,
          category: habit.category,
          color_theme: habit.color_theme,
          completions_30: totalLogs,
          current_streak: currentStreak ? currentStreak.length : 0,
        };
      })
    );

    results.sort((a, b) => b.completions_30 - a.completions_30);
    res.json(results.slice(0, 3));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getNeedsAttention = async (req, res) => {
  try {
    const habits = await Habit.find({ user_id: req.user._id, is_archived: false });
    const fourteenDaysAgo = addDays(formatDate(new Date()), -14);
    const today = formatDate(new Date());

    const results = await Promise.all(
      habits.map(async (habit) => {
        const totalDays = 14;
        const completed = await HabitLog.countDocuments({
          habit_id: habit._id,
          is_completed: true,
          log_date: { $gte: fourteenDaysAgo, $lte: today },
        });

        const rate = Math.round((completed / totalDays) * 100);

        return {
          id: habit._id,
          name: habit.name,
          icon: habit.icon,
          category: habit.category,
          color_theme: habit.color_theme,
          completion_rate_14: rate,
          completed_14: completed,
          total_days: totalDays,
        };
      })
    );

    const needsAttention = results.filter(r => r.completion_rate_14 < 50);
    res.json(needsAttention);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMonthlySummary = async (req, res) => {
  try {
    const now = new Date();
    const monthStart = formatDate(new Date(now.getFullYear(), now.getMonth(), 1));
    const today = formatDate(now);

    const habitIds = (await Habit.find({ user_id: req.user._id, is_archived: false }).select('_id')).map(h => h._id);

    const monthLogs = await HabitLog.find({
      habit_id: { $in: habitIds },
      log_date: { $gte: monthStart, $lte: today },
      is_completed: true,
    });

    const totalCompletions = monthLogs.length;
    const habitsCompleted = new Set(monthLogs.map(l => l.habit_id.toString())).size;
    const activeHabits = habitIds.length;

    const avgRate = activeHabits > 0 ? Math.round((totalCompletions / (activeHabits * now.getDate())) * 100) : 0;

    const bestStreak = await Streak.findOne({ habit_id: { $in: habitIds }, is_current: true })
      .sort({ length: -1 })
      .populate('habit_id', 'name');

    const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });

    let summary;
    if (totalCompletions === 0) {
      summary = `This month (${monthName}) hasn't seen any habit completions yet. Time to get started!`;
    } else {
      let streakText = '';
      if (bestStreak && bestStreak.length >= 3) {
        streakText = ` Your longest streak was ${bestStreak.habit_id?.name || 'a habit'} at ${bestStreak.length} days!`;
      } else {
        streakText = ' Keep building those streaks!';
      }

      summary = `This month (${monthName}) you completed ${habitsCompleted} habits ${totalCompletions} times, maintaining an average completion rate of ${avgRate}%.${streakText}`;
    }

    res.json({ summary, month: monthName, total_completions: totalCompletions, habits_completed: habitsCompleted, avg_rate: avgRate });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
