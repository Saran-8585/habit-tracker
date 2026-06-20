import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Droplet, Dumbbell, Book, Brain, Moon, Apple, Pen, Footprints, Check } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Toggle } from '../components/ui/Toggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { cn } from '../utils/cn';

const presetHabits = [
  { name: 'Drink Water', icon: Droplet, category: 'Health', color: '#3b82f6' },
  { name: 'Exercise', icon: Dumbbell, category: 'Fitness', color: '#f97316' },
  { name: 'Read', icon: Book, category: 'Learning', color: '#8b5cf6' },
  { name: 'Meditate', icon: Brain, category: 'Mindfulness', color: '#10b981' },
  { name: 'Sleep Early', icon: Moon, category: 'Health', color: '#0d9488' },
  { name: 'No Sugar', icon: Apple, category: 'Health', color: '#ef4444' },
  { name: 'Journal', icon: Pen, category: 'Mindfulness', color: '#ec4899' },
  { name: 'Walk 10k Steps', icon: Footprints, category: 'Fitness', color: '#f59e0b' },
];

const iconMap = {
  Droplet, Dumbbell, Book, Brain, Moon, Apple, Pen, Footprints,
};

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState([]);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('09:00');
  const [loading, setLoading] = useState(false);
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const toggleHabit = (name) => {
    setSelected(prev =>
      prev.includes(name) ? prev.filter(h => h !== name) : [...prev, name]
    );
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      for (const name of selected) {
        const preset = presetHabits.find(h => h.name === name);
        await api.post('/habits', {
          name,
          icon: preset.name.replace(/\s/g, ''),
          category: preset.category,
          color_theme: preset.color,
          frequency_type: 'daily',
          time_of_day: 'Anytime',
          start_date: new Date().toISOString().split('T')[0],
          reminder_enabled: reminderEnabled,
          reminder_time: reminderTime,
        });
      }

      await api.patch('/auth/onboarding-complete');
      updateUser({ has_onboarded: true });

      if (reminderEnabled && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }

      addToast('Setup complete! Welcome aboard 🔥', 'success');
      navigate('/dashboard');
    } catch (err) {
      addToast('Something went wrong', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="flex justify-center gap-2 mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className={cn(
              'w-3 h-3 rounded-full transition-colors',
              s === step ? 'bg-primary' : s < step ? 'bg-primary/50' : 'bg-gray-300 dark:bg-gray-600'
            )} />
          ))}
        </div>

        {step === 1 && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 text-center animate-fade-in-up">
            <Flame size={48} className="mx-auto text-primary mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Welcome to HabitTracker!</h1>
            <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-8">
              Build better habits, track your progress, and achieve your goals.
              This quick setup will get you started in under a minute.
            </p>
            <Button size="lg" onClick={() => setStep(2)}>Get Started</Button>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 animate-fade-in-up">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Pick Your Starter Habits</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Choose habits you want to build — you can always add more later.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {presetHabits.map(habit => {
                const Icon = iconMap[habit.name.replace(/\s/g, '')] || Dumbbell;
                const isSelected = selected.includes(habit.name);
                return (
                  <div
                    key={habit.name}
                    onClick={() => toggleHabit(habit.name)}
                    className={cn(
                      'relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all',
                      isSelected
                        ? 'border-primary bg-primary/5 dark:bg-primary/10'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    )}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                        <Check size={12} className="text-white" />
                      </div>
                    )}
                    <Icon size={28} style={{ color: habit.color }} />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{habit.name}</span>
                    <span className="text-xs text-gray-400">{habit.category}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={() => setStep(3)} disabled={selected.length === 0}>
                Next ({selected.length} selected)
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 animate-fade-in-up">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Set Your Reminder Preference</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Get daily nudges to keep your habits on track.</p>

            <div className="space-y-6 mb-8">
              <Toggle enabled={reminderEnabled} onChange={() => setReminderEnabled(!reminderEnabled)} label="Enable daily reminders" />
              {reminderEnabled && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Preferred reminder time</label>
                  <Input type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)} />
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
              <Button onClick={handleFinish} loading={loading}>Finish Setup</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
