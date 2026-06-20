const HabitLog = require('../models/HabitLog');
const Habit = require('../models/Habit');
const Streak = require('../models/Streak');

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayNamesFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr, days) {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

function getDayName(dateStr) {
  const d = parseDate(dateStr);
  return dayNames[d.getDay()];
}

function isSameOrBefore(a, b) {
  return a <= b;
}

function isConsecutiveScheduled(habit, prevDate, currDate) {
  const prev = parseDate(prevDate);
  const curr = parseDate(currDate);
  const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return false;

  switch (habit.frequency_type) {
    case 'daily':
      return diffDays === 1;

    case 'specific_days': {
      const days = habit.frequency_days || [];
      if (!days.length) return diffDays === 1;
      let expectedNext = addDays(prevDate, 1);
      while (true) {
        if (expectedNext === currDate) return true;
        const dName = getDayName(expectedNext);
        if (days.includes(dName)) break;
        expectedNext = addDays(expectedNext, 1);
        const parsedNext = parseDate(expectedNext);
        if (parsedNext > curr) break;
      }
      return false;
    }

    case 'custom_interval': {
      const interval = habit.custom_interval || 1;
      return diffDays === interval;
    }

    case 'times_per_week': {
      const count = habit.frequency_count || 1;
      const prevWeek = getISOWeek(prevDate);
      const currWeek = getISOWeek(currDate);

      if (prevWeek === currWeek) return true;

      const prevWeekStart = getWeekStart(prevDate);
      const currWeekStart = getWeekStart(currDate);

      if (currWeekStart !== prevWeekStart) {
        const weekDiff = Math.round((parseDate(currWeekStart) - parseDate(prevWeekStart)) / (7 * 86400000));
        if (weekDiff === 1) return true;
      }

      return diffDays <= 7;
    }

    default:
      return diffDays === 1;
  }
}

function getISOWeek(dateStr) {
  const d = parseDate(dateStr);
  const dayNum = d.getDay();
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function getWeekStart(dateStr) {
  const d = parseDate(dateStr);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return formatDate(d);
}

async function recalculateStreak(habitId) {
  const habit = await Habit.findById(habitId);
  if (!habit) return null;

  const logs = await HabitLog.find({ habit_id: habitId, is_completed: true }).sort({ log_date: 1 });

  await Streak.deleteMany({ habit_id: habitId });

  if (logs.length === 0) {
    return { length: 0, is_current: false };
  }

  const streaks = [];
  let currentStreak = {
    start_date: logs[0].log_date,
    end_date: logs[0].log_date,
    length: 1,
  };

  for (let i = 1; i < logs.length; i++) {
    const prevDate = logs[i - 1].log_date;
    const currDate = logs[i].log_date;

    if (isConsecutiveScheduled(habit, prevDate, currDate)) {
      currentStreak.end_date = currDate;
      currentStreak.length++;
    } else {
      streaks.push({ ...currentStreak });
      currentStreak = {
        start_date: currDate,
        end_date: currDate,
        length: 1,
      };
    }
  }
  streaks.push({ ...currentStreak });

  const streakDocs = streaks.map((s, idx) => ({
    habit_id: habitId,
    start_date: s.start_date,
    end_date: s.end_date,
    length: s.length,
    is_current: idx === streaks.length - 1,
  }));

  if (streakDocs.length > 0) {
    await Streak.insertMany(streakDocs);
  }

  const last = streakDocs[streakDocs.length - 1];
  return last || { length: 0, is_current: false };
}

module.exports = { recalculateStreak, parseDate, formatDate, addDays };
