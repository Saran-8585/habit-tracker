import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame, Eye, Edit3, Archive, RotateCcw, Plus,
  Filter, ArrowUpDown, Search,
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { CardSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { cn } from '../utils/cn';

const categoryColors = {
  Health: 'green', Fitness: 'orange', Mindfulness: 'purple',
  Productivity: 'blue', Learning: 'teal', Social: 'amber', Other: 'gray',
};

const frequencyLabels = {
  daily: 'Daily', specific_days: 'Weekly', times_per_week: 'X/Week', custom_interval: 'Custom',
};

export function HabitsListPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('active');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    loadHabits();
  }, [view]);

  const loadHabits = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/habits?archived=${view === 'archived'}`);
      setHabits(data);
    } catch { addToast('Failed to load habits', 'error'); }
    setLoading(false);
  };

  const archiveHabit = async (id) => {
    try {
      await api.patch(`/habits/${id}/archive`);
      setHabits(prev => prev.filter(h => h._id !== id));
      addToast('Habit archived', 'success');
    } catch { addToast('Failed to archive', 'error'); }
  };

  const restoreHabit = async (id) => {
    try {
      await api.patch(`/habits/${id}/restore`);
      loadHabits();
      addToast('Habit restored', 'success');
    } catch { addToast('Failed to restore', 'error'); }
  };

  const getCompletionBadge = (rate) => {
    if (rate >= 80) return 'green';
    if (rate >= 50) return 'amber';
    return 'red';
  };

  const filtered = habits
    .filter(h => !categoryFilter || h.category === categoryFilter)
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'streak') return (b.current_streak || 0) - (a.current_streak || 0);
      if (sortBy === 'created') return new Date(b.created_at) - new Date(a.created_at);
      return 0;
    });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">All Habits</h1>
        <Button onClick={() => navigate('/habits/new')}>
          <Plus size={16} /> New Habit
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          <button onClick={() => setView('active')} className={cn('px-4 py-1.5 rounded-md text-sm font-medium transition-colors', view === 'active' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500')}>Active</button>
          <button onClick={() => setView('archived')} className={cn('px-4 py-1.5 rounded-md text-sm font-medium transition-colors', view === 'archived' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500')}>Archived</button>
        </div>

        <select className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {['Health', 'Fitness', 'Mindfulness', 'Productivity', 'Learning', 'Social', 'Other'].map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="name">Sort by Name</option>
          <option value="streak">Sort by Streak</option>
          <option value="created">Sort by Created</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map(i => <CardSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-3">
              {view === 'active' ? 'No habits yet' : 'No archived habits'}
            </p>
            {view === 'active' && <Button onClick={() => navigate('/habits/new')}>Create Your First Habit</Button>}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map(habit => (
            <Card key={habit._id} className="relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: habit.color_theme }} />
              <CardContent className="p-5 pl-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Flame size={16} style={{ color: habit.color_theme }} />
                      <h3 className="font-semibold text-gray-900 dark:text-white truncate">{habit.name}</h3>
                      <Badge color={categoryColors[habit.category] || 'gray'}>{habit.category}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                      {frequencyLabels[habit.frequency_type] || habit.frequency_type}
                    </p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1 text-orange-500 font-medium">
                        <Flame size={14} /> {habit.current_streak || 0} days
                      </span>
                      <Badge color={getCompletionBadge(habit.completion_rate_30)}>
                        {habit.completion_rate_30 || 0}% rate
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <button onClick={() => navigate(`/habits/${habit._id}`)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400" title="View">
                      <Eye size={16} />
                    </button>
                    <button onClick={() => navigate(`/habits/edit/${habit._id}`)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400" title="Edit">
                      <Edit3 size={16} />
                    </button>
                    {view === 'active' ? (
                      <button onClick={() => archiveHabit(habit._id)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400" title="Archive">
                        <Archive size={16} />
                      </button>
                    ) : (
                      <button onClick={() => restoreHabit(habit._id)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400" title="Restore">
                        <RotateCcw size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
