import { useState, useEffect } from 'react';
import { User, Lock, Download, Trash2, Moon, Sun, Bell, Clock, Calendar } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Toggle } from '../components/ui/Toggle';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useReminders } from '../hooks/useReminders';
import api from '../utils/api';

export function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const { theme, toggleTheme, setTheme } = useTheme();
  const { addToast } = useToast();
  const { getPermissionStatus, requestPermission } = useReminders(addToast);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [reminderTime, setReminderTime] = useState(user?.default_reminder_time || '09:00');
  const [weekStart, setWeekStart] = useState(user?.week_starts_on || 'Monday');
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [showClear, setShowClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [permStatus, setPermStatus] = useState(getPermissionStatus());

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setReminderTime(user.default_reminder_time || '09:00');
      setWeekStart(user.week_starts_on || 'Monday');
    }
  }, [user]);

  const handleProfileUpdate = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/profile', {
        name, email, default_reminder_time: reminderTime,
        week_starts_on: weekStart, theme_preference: theme,
      });
      updateUser(data);
      addToast('Profile updated!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to update', 'error');
    }
    setSaving(false);
  };

  const handlePasswordChange = async () => {
    if (newPw.length < 6) {
      addToast('Password must be at least 6 characters', 'error');
      return;
    }
    setChangingPw(true);
    try {
      await api.put('/profile/password', { current_password: currPw, new_password: newPw });
      addToast('Password changed!', 'success');
      setCurrPw('');
      setNewPw('');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to change password', 'error');
    }
    setChangingPw(false);
  };

  const handleExport = async () => {
    try {
      const { data } = await api.get('/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'habit-tracker-export.json';
      a.click();
      URL.revokeObjectURL(url);
      addToast('Data exported!', 'success');
    } catch { addToast('Export failed', 'error'); }
  };

  const handleClearData = async () => {
    setClearing(true);
    try {
      await api.delete('/profile/data');
      addToast('All data cleared', 'success');
    } catch { addToast('Failed to clear data', 'error'); }
    setClearing(false);
    setShowClear(false);
  };

  const handleRequestPermission = async () => {
    const status = await requestPermission();
    setPermStatus(status);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile & Settings</h1>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <User size={20} className="text-primary" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Profile</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
              <Input value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
          </div>
          <div className="text-sm text-gray-500 flex items-center gap-2">
            <Calendar size={14} />
            Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
          </div>
          <Button onClick={handleProfileUpdate} loading={saving}>Save Profile</Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <Lock size={20} className="text-primary" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Change Password</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Password</label>
              <Input type="password" value={currPw} onChange={e => setCurrPw(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Password</label>
              <Input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} />
            </div>
          </div>
          <Button onClick={handlePasswordChange} loading={changingPw} disabled={!currPw || !newPw}>Update Password</Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <Clock size={20} className="text-primary" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Preferences</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Default Reminder Time</label>
              <Input type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Week Starts On</label>
              <select className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={weekStart} onChange={e => setWeekStart(e.target.value)}>
                <option value="Monday">Monday</option>
                <option value="Sunday">Sunday</option>
              </select>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {theme === 'dark' ? <Moon size={18} className="text-gray-500" /> : <Sun size={18} className="text-amber-500" />}
                <span className="text-sm text-gray-700 dark:text-gray-300">Theme: {theme === 'dark' ? 'Dark' : 'Light'}</span>
              </div>
              <Toggle enabled={theme === 'dark'} onChange={toggleTheme} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-gray-500" />
                <div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Notifications</span>
                  <p className="text-xs text-gray-400">{permStatus}</p>
                </div>
              </div>
              {permStatus !== 'granted' && (
                <Button size="sm" variant="secondary" onClick={handleRequestPermission}>Enable</Button>
              )}
            </div>
          </div>
          <Button onClick={handleProfileUpdate} loading={saving}>Save Preferences</Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <Download size={20} className="text-primary" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Data Management</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={handleExport}>
              <Download size={16} /> Export My Data
            </Button>
            <Button variant="danger" onClick={() => setShowClear(true)}>
              <Trash2 size={16} /> Clear All Data
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={showClear}
        onClose={() => setShowClear(false)}
        onConfirm={handleClearData}
        title="Clear All Data"
        message="This will permanently delete all your habits, logs, streaks, and reminders. Your account will be kept."
        confirmText="Clear Everything"
        requireType="DELETE"
        loading={clearing}
      />
    </div>
  );
}
