import { useState, useEffect } from 'react';
import { Bell, Clock, Volume2, VolumeX, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Toggle } from '../components/ui/Toggle';
import { useToast } from '../context/ToastContext';
import { useReminders } from '../hooks/useReminders';
import api from '../utils/api';
import { cn } from '../utils/cn';

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function RemindersPage() {
  const { addToast } = useToast();
  const { requestPermission, getPermissionStatus } = useReminders(addToast);

  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editTime, setEditTime] = useState('');
  const [permStatus, setPermStatus] = useState(getPermissionStatus());

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reminders');
      setReminders(data);
    } catch { addToast('Failed to load reminders', 'error'); }
    setLoading(false);
  };

  const handleRequestPermission = async () => {
    const status = await requestPermission();
    setPermStatus(status);
    if (status === 'granted') {
      addToast('Notifications enabled!', 'success');
    }
  };

  const toggleReminder = async (habitId) => {
    try {
      await api.patch(`/reminders/${habitId}/toggle`);
      setReminders(prev => prev.map(r =>
        r.habit_id === habitId ? { ...r, is_active: !r.is_active } : r
      ));
      addToast('Reminder toggled', 'success');
    } catch { addToast('Failed to toggle', 'error'); }
  };

  const updateTime = async (habitId) => {
    try {
      await api.put(`/reminders/${habitId}`, { reminder_time: editTime });
      setReminders(prev => prev.map(r =>
        r.habit_id === habitId ? { ...r, reminder_time: editTime } : r
      ));
      setEditingId(null);
      addToast('Reminder time updated', 'success');
    } catch { addToast('Failed to update', 'error'); }
  };

  const today = new Date();
  const todayStr = dayNames[today.getDay() === 0 ? 6 : today.getDay() - 1];
  const currentTime = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reminders</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage your habit reminders and notification preferences</p>
        </div>
      </div>

      <Card className={cn(
        permStatus === 'granted' ? 'border-green-200 bg-green-50 dark:bg-green-900/10 dark:border-green-800' :
        permStatus === 'denied' ? 'border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-800' :
        'border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800'
      )}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {permStatus === 'granted' ? <Volume2 size={20} className="text-green-600" /> :
               permStatus === 'denied' ? <VolumeX size={20} className="text-red-500" /> :
               <AlertCircle size={20} className="text-amber-500" />}
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Browser Notifications: {permStatus === 'granted' ? 'Enabled' : permStatus === 'denied' ? 'Blocked' : 'Not Set'}
                </p>
                <p className="text-xs text-gray-500">
                  {permStatus === 'granted' ? 'You will receive browser notifications for reminders.' :
                   permStatus === 'denied' ? 'Notifications are blocked. Update your browser settings to enable.' :
                   'Allow notifications to receive browser popups for reminders.'}
                </p>
              </div>
            </div>
            {permStatus !== 'granted' && permStatus !== 'denied' && (
              <Button size="sm" onClick={handleRequestPermission}>Enable</Button>
            )}
            {permStatus === 'denied' && (
              <Button size="sm" variant="secondary" onClick={handleRequestPermission}>Retry</Button>
            )}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse" />)}
        </div>
      ) : reminders.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Bell size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">No reminders configured</p>
            <p className="text-xs text-gray-400 mt-1">Enable reminders when creating or editing a habit</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reminders.map(r => (
            <Card key={r._id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bell size={18} className={cn(r.is_active ? 'text-primary' : 'text-gray-300')} />
                    <div>
                      <p className={cn('text-sm font-medium', r.is_active ? 'text-gray-900 dark:text-white' : 'text-gray-400 line-through')}>
                        {r.habit_name}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {editingId === r.habit_id ? (
                          <div className="flex items-center gap-2">
                            <Input type="time" value={editTime} onChange={e => setEditTime(e.target.value)} className="w-32" />
                            <Button size="sm" onClick={() => updateTime(r.habit_id)}>Save</Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500 font-mono">{r.reminder_time}</span>
                            <button onClick={() => { setEditingId(r.habit_id); setEditTime(r.reminder_time); }} className="text-xs text-primary hover:underline">Edit</button>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 mt-1">
                        {dayNames.map(d => (
                          <span key={d} className={cn(
                            'w-5 h-5 flex items-center justify-center text-[9px] rounded font-medium',
                            (r.days_active || []).includes(d)
                              ? 'bg-primary/20 text-primary'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                          )}>
                            {d[0]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <Toggle enabled={r.is_active} onChange={() => toggleReminder(r.habit_id)} />
                </div>
                {r.is_active && r.reminder_time >= currentTime && (r.days_active || []).includes(todayStr) && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-primary">
                    <Clock size={12} /> Scheduled for today at {r.reminder_time}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
