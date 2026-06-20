import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Dumbbell, Droplet, Book, Brain, Moon, Apple, Pen, Footprints,
  Code, Music, Brush, Bike, Heart, Sun, Star, Smile,
  Trophy, Clock, Coffee, Leaf, Backpack, Compass, Cat, Activity,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { Toggle } from '../components/ui/Toggle';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { cn } from '../utils/cn';

const icons = {
  Droplet, Dumbbell, Book, Brain, Moon, Apple, Pen, Footprints,
  Code, Music, Brush, Bike, Heart, Sun, Star, Smile,
  Trophy, Clock, Coffee, Leaf, Backpack, Compass, Cat, Activity,
};

const iconNames = Object.keys(icons);
const categories = ['Health', 'Fitness', 'Mindfulness', 'Productivity', 'Learning', 'Social', 'Other'];
const timesOfDay = ['Anytime', 'Morning', 'Afternoon', 'Evening'];
const colors = ['#0d9488', '#f97316', '#8b5cf6', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];
const dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function HabitFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    icon: 'Dumbbell',
    category: 'Health',
    description: '',
    frequency_type: 'daily',
    frequency_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    frequency_count: 3,
    custom_interval: 2,
    time_of_day: 'Anytime',
    target_value: '',
    target_unit: '',
    color_theme: '#0d9488',
    reminder_enabled: false,
    reminder_time: '09:00',
    start_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (isEdit) {
      setLoading(true);
      api.get(`/habits/${id}`).then(({ data }) => {
        setForm({
          name: data.name,
          icon: data.icon,
          category: data.category,
          description: data.description || '',
          frequency_type: data.frequency_type,
          frequency_days: data.frequency_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          frequency_count: data.frequency_count || 3,
          custom_interval: data.custom_interval || 2,
          time_of_day: data.time_of_day,
          target_value: data.target_value || '',
          target_unit: data.target_unit || '',
          color_theme: data.color_theme,
          reminder_enabled: data.reminder_enabled,
          reminder_time: data.reminder_time || '09:00',
          start_date: data.start_date ? data.start_date.split('T')[0] : new Date().toISOString().split('T')[0],
        });
      }).catch(() => {
        addToast('Failed to load habit', 'error');
        navigate('/habits');
      }).finally(() => setLoading(false));
    }
  }, [id]);

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Habit name is required', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        target_value: form.target_value ? Number(form.target_value) : null,
        frequency_count: form.frequency_count ? Number(form.frequency_count) : null,
        custom_interval: form.custom_interval ? Number(form.custom_interval) : null,
      };

      if (isEdit) {
        await api.put(`/habits/${id}`, payload);
        addToast('Habit updated!', 'success');
      } else {
        await api.post('/habits', payload);
        addToast('Habit created! 🔥', 'success');
      }
      navigate('/habits');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to save', 'error');
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const IconComponent = icons[form.icon] || Dumbbell;

  return (
    <div className="max-w-2xl mx-auto animate-fade-in-up">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">{isEdit ? 'Edit Habit' : 'Create New Habit'}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardContent className="p-6 space-y-5">
            <h3 className="font-medium text-gray-900 dark:text-white">Basic Details</h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Icon</label>
              <div className="grid grid-cols-8 gap-2">
                {iconNames.map(name => {
                  const I = icons[name];
                  return (
                    <button key={name} type="button" onClick={() => update('icon', name)}
                      className={cn(
                        'p-2 rounded-lg border-2 transition-all',
                        form.icon === name ? 'border-primary bg-primary/10' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                      )}
                    >
                      <I size={20} className="mx-auto" style={{ color: form.icon === name ? '#0d9488' : '#6b7280' }} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <Input value={form.name} onChange={e => update('name', e.target.value)} placeholder="e.g. Morning Walk" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                <select className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.category} onChange={e => update('category', e.target.value)}>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description (optional)</label>
              <textarea className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 resize-none" rows={2} value={form.description} onChange={e => update('description', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <h3 className="font-medium text-gray-900 dark:text-white">Schedule</h3>

            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input type="radio" name="freq" checked={form.frequency_type === 'daily'} onChange={() => update('frequency_type', 'daily')} className="text-primary" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Every day</span>
              </label>
              <label className="flex items-center gap-3">
                <input type="radio" name="freq" checked={form.frequency_type === 'specific_days'} onChange={() => update('frequency_type', 'specific_days')} className="text-primary" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Specific days</span>
              </label>
              {form.frequency_type === 'specific_days' && (
                <div className="flex gap-2 ml-7">
                  {dayOptions.map(d => (
                    <button key={d} type="button" onClick={() => {
                      const days = form.frequency_days.includes(d) ? form.frequency_days.filter(x => x !== d) : [...form.frequency_days, d];
                      update('frequency_days', days);
                    }} className={cn(
                      'w-9 h-9 rounded-full text-xs font-medium border transition-colors',
                      form.frequency_days.includes(d) ? 'bg-primary text-white border-primary' : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400'
                    )}>
                      {d[0]}
                    </button>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-3">
                <input type="radio" name="freq" checked={form.frequency_type === 'times_per_week'} onChange={() => update('frequency_type', 'times_per_week')} className="text-primary" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Times per week</span>
              </label>
              {form.frequency_type === 'times_per_week' && (
                <div className="ml-7">
                  <Input type="number" min={1} max={7} value={form.frequency_count} onChange={e => update('frequency_count', e.target.value)} className="w-24" />
                </div>
              )}
              <label className="flex items-center gap-3">
                <input type="radio" name="freq" checked={form.frequency_type === 'custom_interval'} onChange={() => update('frequency_type', 'custom_interval')} className="text-primary" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Every X days</span>
              </label>
              {form.frequency_type === 'custom_interval' && (
                <div className="ml-7 flex items-center gap-2">
                  <span className="text-sm text-gray-500">Every</span>
                  <Input type="number" min={1} value={form.custom_interval} onChange={e => update('custom_interval', e.target.value)} className="w-20" />
                  <span className="text-sm text-gray-500">days</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time of Day</label>
              <div className="flex gap-2">
                {timesOfDay.map(t => (
                  <button key={t} type="button" onClick={() => update('time_of_day', t)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                      form.time_of_day === t ? 'bg-primary text-white border-primary' : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-gray-400'
                    )}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <h3 className="font-medium text-gray-900 dark:text-white">Target & Goal (optional)</h3>
            <div className="flex items-center gap-2">
              <Input type="number" placeholder="8" value={form.target_value} onChange={e => update('target_value', e.target.value)} className="w-24" />
              <Input placeholder="glasses, minutes, etc." value={form.target_unit} onChange={e => update('target_unit', e.target.value)} className="flex-1" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <h3 className="font-medium text-gray-900 dark:text-white">Color Theme</h3>
            <div className="flex gap-3">
              {colors.map(c => (
                <button key={c} type="button" onClick={() => update('color_theme', c)}
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-all',
                    form.color_theme === c ? 'border-gray-900 dark:border-white scale-110' : 'border-transparent'
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <h3 className="font-medium text-gray-900 dark:text-white">Reminder</h3>
            <Toggle enabled={form.reminder_enabled} onChange={() => update('reminder_enabled', !form.reminder_enabled)} label="Enable reminder for this habit" />
            {form.reminder_enabled && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reminder Time</label>
                <Input type="time" value={form.reminder_time} onChange={e => update('reminder_time', e.target.value)} className="w-40" />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save Changes' : 'Create Habit'}
          </Button>
        </div>
      </form>
    </div>
  );
}
