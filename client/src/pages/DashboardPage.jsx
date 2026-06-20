import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame, Zap, Target, CalendarCheck, Brain, MoreVertical,
  Edit3, Eye, Archive, Trash2, Check, Bell, Clock, Trophy,
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useReminders } from '../hooks/useReminders';
import api from '../utils/api';
import { cn } from '../utils/cn';

const quotes = [
  "The secret of getting ahead is getting started. — Mark Twain",
  "Small daily improvements over time lead to stunning results. — Robin Sharma",
  "Success is the sum of small efforts repeated day in and day out. — Robert Collier",
  "You don't have to be extreme, just consistent. — Unknown",
  "Motivation is what gets you started. Habit is what keeps you going. — Jim Ryun",
  "The chains of habit are too weak to be felt until they are too strong to be broken. — Samuel Johnson",
  "First we make our habits, then our habits make us. — Charles C. Noble",
  "Habits are the compound interest of self-improvement. — James Clear",
  "Every action you take is a vote for the type of person you wish to become. — James Clear",
  "The most powerful habit is the habit of creating habits. — Unknown",
  "Discipline is choosing between what you want now and what you want most. — Abraham Lincoln",
  "Habit is stronger than reason. — George Santayana",
  "We are what we repeatedly do. Excellence, then, is not an act, but a habit. — Aristotle",
  "The hardest part about building a new habit is just showing up. — James Clear",
  "Your habits shape your identity. — James Clear",
  "A habit cannot be tossed out the window; it must be coaxed down the stairs a step at a time. — Mark Twain",
  "Motivation is fleeting, but habits are forever. — Unknown",
  "Be the designer of your world, not merely the consumer of it. — James Clear",
  "You do not rise to the level of your goals. You fall to the level of your systems. — James Clear",
  "Make your habits so easy you can't say no. — Leo Babauta",
];

const streakColor = (days) => {
  if (days === 0) return '#9ca3af';
  if (days < 7) return '#f97316';
  if (days < 30) return '#ea580c';
  return '#f59e0b';
};

const streakGlow = (days) => {
  if (days === 0) return '';
  if (days < 7) return '';
  if (days < 30) return 'animate-pulse-glow';
  return 'animate-streak-gold';
};

const categoryColors = {
  Health: 'green', Fitness: 'orange', Mindfulness: 'purple',
  Productivity: 'blue', Learning: 'teal', Social: 'amber', Other: 'gray',
};

export function DashboardPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const { requestPermission, snooze } = useReminders(addToast);

  const [todayHabits, setTodayHabits] = useState([]);
  const [stats, setStats] = useState(null);
  const [longestStreak, setLongestStreak] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(null);

  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000);
  const quote = quotes[dayOfYear % quotes.length];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [habitsRes, statsRes, streakRes, remindersRes] = await Promise.all([
        api.get('/habits/today'),
        api.get('/analytics/summary'),
        api.get('/streaks/longest'),
        api.get('/reminders'),
      ]);
      setTodayHabits(habitsRes.data);
      setStats(statsRes.data);
      setLongestStreak(streakRes.data);
      setReminders(remindersRes.data);
    } catch (err) {
      addToast('Failed to load dashboard', 'error');
    }
    setLoading(false);
  };

  const toggleComplete = async (habitId) => {
    try {
      const { data } = await api.post('/logs', { habit_id: habitId });
      if (data.milestone) {
        addToast(`🔥 ${data.milestone} day streak!`, 'streak');
      }
      setTodayHabits(prev => prev.map(h =>
        h._id === habitId ? { ...h, completed_today: !h.completed_today, current_streak: data.streak?.length || h.current_streak } : h
      ));
    } catch {
      addToast('Failed to update', 'error');
    }
  };

  const archiveHabit = async (habitId) => {
    try {
      await api.patch(`/habits/${habitId}/archive`);
      setTodayHabits(prev => prev.filter(h => h._id !== habitId));
      addToast('Habit archived', 'success');
    } catch {
      addToast('Failed to archive', 'error');
    }
  };

  const deleteHabit = async (habitId) => {
    try {
      await api.delete(`/habits/${habitId}`);
      setTodayHabits(prev => prev.filter(h => h._id !== habitId));
      addToast('Habit deleted', 'success');
    } catch {
      addToast('Failed to delete', 'error');
    }
  };

  const completedCount = todayHabits.filter(h => h.completed_today).length;
  const totalCount = todayHabits.length;
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const nowTime = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
  const upcomingReminders = reminders.filter(r => {
    if (!r.is_active) return false;
    const habit = todayHabits.find(h => h._id === r.habit_id);
    if (habit && habit.completed_today) return false;
    return r.reminder_time >= nowTime;
  }).sort((a, b) => a.reminder_time.localeCompare(b.reminder_time)).slice(0, 5);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonSummary />
        <div className="grid gap-4">
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Good {today.getHours() < 12 ? 'Morning' : today.getHours() < 18 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{dateStr}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <ProgressRing progress={progress} size={56} strokeWidth={5} />
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Today</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{completedCount}/{totalCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={Flame} label="Longest Streak" value={`${longestStreak?.length || 0} days`} sub={longestStreak?.habit?.name} color="text-orange-500" />
        <StatCard icon={Target} label="Active Habits" value={stats?.active_habits || 0} color="text-primary" />
        <StatCard icon={Zap} label="This Week Rate" value={`${stats?.completion_rate_30 || 0}%`} color="text-purple-500" />
        <StatCard icon={CalendarCheck} label="Total Completions" value={stats?.total_completions || 0} color="text-blue-500" />
      </div>

      <Card className="bg-gradient-to-r from-primary/5 to-transparent border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Brain size={20} className="text-primary mt-0.5 shrink-0" />
            <p className="text-sm text-gray-700 dark:text-gray-300 italic">"{quote}"</p>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Today's Habits</h2>
        {todayHabits.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400 mb-3">No habits scheduled for today</p>
              <Button onClick={() => navigate('/habits/new')}>Create a Habit</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {[...todayHabits]
              .sort((a, b) => a.completed_today - b.completed_today)
              .map(habit => (
                <HabitCard
                  key={habit._id}
                  habit={habit}
                  onToggle={toggleComplete}
                  onEdit={() => navigate(`/habits/edit/${habit._id}`)}
                  onView={() => navigate(`/habits/${habit._id}`)}
                  onArchive={archiveHabit}
                  onDelete={deleteHabit}
                  menuOpen={menuOpen}
                  setMenuOpen={setMenuOpen}
                  snooze={snooze}
                />
              ))}
          </div>
        )}
      </div>

      {upcomingReminders.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upcoming Reminders</h2>
          <Card>
            <CardContent className="p-4 space-y-3">
              {upcomingReminders.map(r => (
                <div key={r._id} className="flex items-center gap-3 text-sm">
                  <Bell size={16} className="text-primary" />
                  <span className="text-gray-700 dark:text-gray-300 flex-1">{r.habit_name}</span>
                  <span className="text-gray-500 dark:text-gray-400 font-mono text-xs">{r.reminder_time}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Icon size={20} className={color || 'text-gray-400'} />
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-base font-bold text-gray-900 dark:text-white">{value}</p>
            {sub && <p className="text-xs text-gray-400 truncate max-w-[120px]">{sub}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function HabitCard({ habit, onToggle, onEdit, onView, onArchive, onDelete, menuOpen, setMenuOpen, snooze }) {
  const sColor = streakColor(habit.current_streak);
  const sGlow = streakGlow(habit.current_streak);

  return (
    <Card className={cn(
      'relative overflow-hidden transition-all duration-300',
      habit.completed_today && 'opacity-60'
    )}>
      <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: habit.color_theme }} />
      <CardContent className="p-4 pl-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onToggle(habit._id)}
            className={cn(
              'w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-200 shrink-0',
              habit.completed_today
                ? 'bg-primary border-primary text-white animate-check-bounce'
                : 'border-gray-300 dark:border-gray-600 hover:border-primary'
            )}
          >
            {habit.completed_today && <Check size={16} />}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn(
                'text-sm font-medium',
                habit.completed_today ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-white'
              )}>
                {habit.name}
              </span>
              <Badge color={categoryColors[habit.category] || 'gray'}>{habit.category}</Badge>
              {habit.time_of_day !== 'Anytime' && (
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Clock size={11} /> {habit.time_of_day}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={cn('flex items-center gap-1', sGlow)}>
              <Flame size={18} style={{ color: sColor }} />
              <span className="text-sm font-bold" style={{ color: sColor }}>{habit.current_streak}</span>
            </div>

            <div className="relative">
              <button onClick={() => setMenuOpen(menuOpen === habit._id ? null : habit._id)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                <MoreVertical size={16} className="text-gray-400" />
              </button>
              {menuOpen === habit._id && (
                <div className="absolute right-0 top-8 z-30 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 animate-fade-in-up">
                  <MenuItem icon={Eye} onClick={onView}>View Details</MenuItem>
                  <MenuItem icon={Edit3} onClick={onEdit}>Edit</MenuItem>
                  <MenuItem icon={Archive} onClick={() => onArchive(habit._id)}>Archive</MenuItem>
                  <MenuItem icon={Trash2} onClick={() => onDelete(habit._id)} className="text-red-600">Delete</MenuItem>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MenuItem({ icon: Icon, children, onClick, className }) {
  return (
    <button onClick={onClick} className={cn('w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700', className)}>
      <Icon size={14} /> {children}
    </button>
  );
}

function SkeletonSummary() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      <div className="grid grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse" />
        ))}
      </div>
    </div>
  );
}
