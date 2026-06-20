require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Streak = require('../models/Streak');
const Reminder = require('../models/Reminder');

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

function getDayName(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(y, m - 1, d).getDay()];
}

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const habitIcons = ['Droplet', 'Dumbbell', 'Book', 'Brain', 'Moon', 'Apple', 'Pen', 'Footprints', 'Code', 'Music', 'Brush', 'Bike', 'Activity', 'Heart', 'Sun', 'Star', 'Smile', 'Trophy', 'Clock', 'Cat', 'Coffee', 'Leaf', 'Backpack', 'Compass'];
const colors = ['#0d9488', '#f97316', '#8b5cf6', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

function isScheduled(habit, dateStr) {
  const dayName = getDayName(dateStr);
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const startDate = new Date(habit.start_date + 'T00:00:00');
  if (date < startDate) return false;
  if (date > today) return false;

  switch (habit.frequency_type) {
    case 'daily': return true;
    case 'specific_days': return (habit.frequency_days || []).includes(dayName);
    case 'times_per_week': return true;
    case 'custom_interval': {
      const diff = Math.round((date - startDate) / (1000 * 60 * 60 * 24));
      return diff % habit.custom_interval === 0;
    }
    default: return true;
  }
}

function shouldComplete(habit, dateStr, baseRate) {
  if (!isScheduled(habit, dateStr)) return false;
  const dayName = getDayName(dateStr);
  const r = Math.random();

  let rate = baseRate;
  if (dayName === 'Sat' || dayName === 'Sun') {
    rate *= 0.6;
  }

  return r < rate;
}

function getWeekNumber(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const dayNum = d.getDay();
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function isConsecutiveScheduled(habit, prevDate, currDate) {
  const prev = new Date(prevDate + 'T00:00:00');
  const curr = new Date(currDate + 'T00:00:00');
  const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return false;

  switch (habit.frequency_type) {
    case 'daily': return diffDays === 1;
    case 'specific_days': {
      const days = habit.frequency_days || [];
      if (!days.length) return diffDays === 1;
      let expectedNext = addDays(prevDate, 1);
      while (true) {
        if (expectedNext === currDate) return true;
        const dName = getDayName(expectedNext);
        if (days.includes(dName)) break;
        expectedNext = addDays(expectedNext, 1);
        if (new Date(expectedNext + 'T00:00:00') > curr) break;
      }
      return false;
    }
    case 'custom_interval': {
      const interval = habit.custom_interval || 1;
      return diffDays === interval;
    }
    case 'times_per_week': {
      const prevWeek = getWeekNumber(prevDate);
      const currWeek = getWeekNumber(currDate);
      return prevWeek === currWeek || diffDays <= 7;
    }
    default: return diffDays === 1;
  }
}

function calculateStreaks(habit, completedDates) {
  if (completedDates.length === 0) return [];

  completedDates.sort();
  const streaks = [];
  let current = { start_date: completedDates[0], end_date: completedDates[0], length: 1 };

  for (let i = 1; i < completedDates.length; i++) {
    if (isConsecutiveScheduled(habit, completedDates[i - 1], completedDates[i])) {
      current.end_date = completedDates[i];
      current.length++;
    } else {
      streaks.push({ ...current });
      current = { start_date: completedDates[i], end_date: completedDates[i], length: 1 };
    }
  }
  streaks.push({ ...current });
  return streaks;
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await Promise.all([
      User.deleteMany({}),
      Habit.deleteMany({}),
      HabitLog.deleteMany({}),
      Streak.deleteMany({}),
      Reminder.deleteMany({}),
    ]);
    console.log('Cleared all collections');

    const salt = await bcrypt.genSalt(10);
    const hashedPw = await bcrypt.hash('habit123', salt);

    const user1 = await User.create({
      name: 'Alex Chen',
      email: 'alex@habits.com',
      password: hashedPw,
      has_onboarded: true,
      theme_preference: 'light',
      week_starts_on: 'Monday',
      default_reminder_time: '08:00',
    });

    const user2 = await User.create({
      name: 'Priya Sharma',
      email: 'priya@habits.com',
      password: hashedPw,
      has_onboarded: true,
      theme_preference: 'dark',
      week_starts_on: 'Sunday',
      default_reminder_time: '07:30',
    });

    console.log('Created users');

    const today = new Date();
    const ninetyDaysAgo = new Date(today);
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const startDate = formatDate(ninetyDaysAgo);

    const user1Habits = [
      { name: 'Drink Water', icon: 'Droplet', category: 'Health', frequency_type: 'daily', target_value: 8, target_unit: 'glasses', color_theme: '#3b82f6', reminder_enabled: true, reminder_time: '09:00', baseRate: 0.85, time_of_day: 'Morning' },
      { name: 'Morning Exercise', icon: 'Dumbbell', category: 'Fitness', frequency_type: 'specific_days', frequency_days: ['Mon', 'Wed', 'Fri'], target_value: 30, target_unit: 'min', color_theme: '#f97316', reminder_enabled: true, reminder_time: '06:30', baseRate: 0.75, time_of_day: 'Morning' },
      { name: 'Read Book', icon: 'Book', category: 'Learning', frequency_type: 'daily', target_value: 20, target_unit: 'pages', color_theme: '#8b5cf6', reminder_enabled: false, baseRate: 0.6, time_of_day: 'Evening' },
      { name: 'Meditate', icon: 'Brain', category: 'Mindfulness', frequency_type: 'daily', target_value: 10, target_unit: 'min', color_theme: '#10b981', reminder_enabled: true, reminder_time: '07:00', baseRate: 0.7, time_of_day: 'Morning' },
      { name: 'Sleep Early', icon: 'Moon', category: 'Health', frequency_type: 'daily', color_theme: '#0d9488', reminder_enabled: true, reminder_time: '22:00', baseRate: 0.55, time_of_day: 'Evening' },
      { name: 'No Sugar', icon: 'Apple', category: 'Health', frequency_type: 'daily', color_theme: '#ef4444', reminder_enabled: false, baseRate: 0.4, time_of_day: 'Anytime' },
    ];

    const user2Habits = [
      { name: 'Journal Writing', icon: 'Pen', category: 'Mindfulness', frequency_type: 'daily', target_value: 5, target_unit: 'min', color_theme: '#ec4899', reminder_enabled: true, reminder_time: '21:00', baseRate: 0.8, time_of_day: 'Evening' },
      { name: 'Walk 10k Steps', icon: 'Footprints', category: 'Fitness', frequency_type: 'daily', target_value: 10000, target_unit: 'steps', color_theme: '#f59e0b', reminder_enabled: true, reminder_time: '17:00', baseRate: 0.65, time_of_day: 'Afternoon' },
      { name: 'Learn to Code', icon: 'Code', category: 'Learning', frequency_type: 'times_per_week', frequency_count: 3, target_value: 45, target_unit: 'min', color_theme: '#3b82f6', reminder_enabled: true, reminder_time: '19:00', baseRate: 0.7, time_of_day: 'Evening' },
      { name: 'Stretch', icon: 'Activity', category: 'Fitness', frequency_type: 'daily', color_theme: '#8b5cf6', reminder_enabled: false, baseRate: 0.5, time_of_day: 'Morning' },
      { name: 'Practice Guitar', icon: 'Music', category: 'Learning', frequency_type: 'custom_interval', custom_interval: 2, target_value: 30, target_unit: 'min', color_theme: '#f97316', reminder_enabled: true, reminder_time: '18:30', baseRate: 0.6, time_of_day: 'Evening' },
      { name: 'Gratitude List', icon: 'Heart', category: 'Mindfulness', frequency_type: 'daily', color_theme: '#ec4899', reminder_enabled: false, baseRate: 0.45, time_of_day: 'Morning' },
    ];

    const allHabits = [];

    for (const hData of user1Habits) {
      const habit = await Habit.create({
        user_id: user1._id,
        name: hData.name,
        icon: hData.icon,
        category: hData.category,
        description: '',
        frequency_type: hData.frequency_type,
        frequency_days: hData.frequency_days || [],
        frequency_count: hData.frequency_count || null,
        custom_interval: hData.custom_interval || null,
        time_of_day: hData.time_of_day,
        target_value: hData.target_value || null,
        target_unit: hData.target_unit || '',
        color_theme: hData.color_theme,
        start_date: startDate,
        reminder_enabled: hData.reminder_enabled,
        reminder_time: hData.reminder_time || '09:00',
        is_archived: false,
      });
      allHabits.push({ habit, baseRate: hData.baseRate });
    }

    for (const hData of user2Habits) {
      const habit = await Habit.create({
        user_id: user2._id,
        name: hData.name,
        icon: hData.icon,
        category: hData.category,
        description: '',
        frequency_type: hData.frequency_type,
        frequency_days: hData.frequency_days || [],
        frequency_count: hData.frequency_count || null,
        custom_interval: hData.custom_interval || null,
        time_of_day: hData.time_of_day,
        target_value: hData.target_value || null,
        target_unit: hData.target_unit || '',
        color_theme: hData.color_theme,
        start_date: startDate,
        reminder_enabled: hData.reminder_enabled,
        reminder_time: hData.reminder_time || '09:00',
        is_archived: false,
      });
      allHabits.push({ habit, baseRate: hData.baseRate });
    }

    console.log('Created 12 habits');

    for (const { habit, baseRate } of allHabits) {
      const completedDates = [];

      for (let i = 0; i < 90; i++) {
        const dateStr = addDays(startDate, i);
        if (isScheduled(habit, dateStr) && shouldComplete(habit, dateStr, baseRate)) {
          await HabitLog.create({
            habit_id: habit._id,
            log_date: dateStr,
            is_completed: true,
            progress_value: habit.target_value ? Math.floor(Math.random() * habit.target_value * 0.5) + Math.floor(habit.target_value * 0.5) : null,
            note: Math.random() > 0.7 ? 'Feeling great today!' : '',
          });
          completedDates.push(dateStr);
        }
      }

      const streaks = calculateStreaks(habit, completedDates);
      for (let i = 0; i < streaks.length; i++) {
        await Streak.create({
          habit_id: habit._id,
          start_date: streaks[i].start_date,
          end_date: streaks[i].end_date,
          length: streaks[i].length,
          is_current: i === streaks.length - 1,
        });
      }
    }

    console.log('Created habit logs and streaks');

    const reminderConfigs = [
      { userEmail: 'alex@habits.com', habitName: 'Drink Water', time: '09:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
      { userEmail: 'alex@habits.com', habitName: 'Morning Exercise', time: '06:30', days: ['Mon', 'Wed', 'Fri'] },
      { userEmail: 'alex@habits.com', habitName: 'Meditate', time: '07:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
      { userEmail: 'alex@habits.com', habitName: 'Sleep Early', time: '22:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
      { userEmail: 'alex@habits.com', habitName: 'Read Book', time: '20:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], inactive: true },
      { userEmail: 'alex@habits.com', habitName: 'No Sugar', time: '08:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], inactive: true },
      { userEmail: 'priya@habits.com', habitName: 'Journal Writing', time: '21:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
      { userEmail: 'priya@habits.com', habitName: 'Walk 10k Steps', time: '17:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
      { userEmail: 'priya@habits.com', habitName: 'Learn to Code', time: '19:00', days: ['Mon', 'Wed', 'Fri'] },
      { userEmail: 'priya@habits.com', habitName: 'Practice Guitar', time: '18:30', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
      { userEmail: 'priya@habits.com', habitName: 'Gratitude List', time: '07:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], inactive: true },
      { userEmail: 'priya@habits.com', habitName: 'Stretch', time: '06:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], inactive: true },
      { userEmail: 'priya@habits.com', habitName: 'Walk 10k Steps', time: '12:00', days: ['Sat', 'Sun'] },
      { userEmail: 'alex@habits.com', habitName: 'Drink Water', time: '14:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      { userEmail: 'priya@habits.com', habitName: 'Journal Writing', time: '12:00', days: ['Sat', 'Sun'] },
    ];

    for (const rc of reminderConfigs) {
      const user = rc.userEmail === 'alex@habits.com' ? user1 : user2;
      const habit = await Habit.findOne({ user_id: user._id, name: rc.habitName });
      if (habit) {
        await Reminder.create({
          habit_id: habit._id,
          reminder_time: rc.time,
          is_active: !rc.inactive,
          days_active: rc.days,
        });
      }
    }

    console.log('Created reminders');

    console.log('\n=== SEED COMPLETE ===');
    console.log('Users:');
    console.log('  alex@habits.com / habit123');
    console.log('  priya@habits.com / habit123');
    console.log(`Total habits: ${await Habit.countDocuments()}`);
    console.log(`Total logs: ${await HabitLog.countDocuments()}`);
    console.log(`Total streaks: ${await Streak.countDocuments()}`);
    console.log(`Total reminders: ${await Reminder.countDocuments()}`);

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
