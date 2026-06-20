import { useEffect, useRef, useCallback } from 'react';
import api from '../utils/api';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function useReminders(addToast) {
  const intervalRef = useRef(null);
  const snoozedRef = useRef([]);

  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    const result = await Notification.requestPermission();
    return result;
  }, []);

  const getPermissionStatus = useCallback(() => {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }, []);

  const checkReminders = useCallback(async () => {
    try {
      const { data: reminders } = await api.get('/reminders');
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayStr = dayNames[now.getDay()];
      const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      for (const reminder of reminders) {
        if (!reminder.is_active) continue;
        if (!reminder.days_active.includes(todayStr)) continue;
        if (reminder.reminder_time !== currentTime) continue;

        const snoozeKey = `${reminder.habit_id}_${currentTime}`;
        if (snoozedRef.current.includes(snoozeKey)) continue;

        const { data: habits } = await api.get('/habits/today');
        const habitToday = habits.find(h => h._id === reminder.habit_id);
        if (habitToday && habitToday.completed_today) continue;

        const title = 'Habit Reminder 🔔';
        const body = `Time to: ${reminder.habit_name}`;

        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(title, { body, icon: '/vite.svg' });
        }

        addToast(`${reminder.habit_name} — time to do it!`, 'info', 8000);
      }
    } catch {
      // silent
    }
  }, [addToast]);

  const snooze = useCallback((habitId) => {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const key = `${habitId}_${currentTime}`;
    snoozedRef.current.push(key);

    setTimeout(() => {
      snoozedRef.current = snoozedRef.current.filter(k => k !== key);
    }, 10 * 60 * 1000);

    addToast('Snoozed for 10 minutes', 'info');
  }, [addToast]);

  useEffect(() => {
    checkReminders();
    intervalRef.current = setInterval(checkReminders, 60000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [checkReminders]);

  return { requestPermission, getPermissionStatus, snooze };
}
